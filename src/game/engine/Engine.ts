// Top-level orchestrator. Owns the scene, all entities, and the simulation
// loop; wires input -> physics -> detection -> camera -> render. Runs a small
// phase machine:
//   launch  — ship on the first planet's pad, only Shift works, a guided
//             gravity-turn ascent carries it into orbit; 2D side camera.
//   flight  — full WASDQE + Ctrl control, chase camera, sequence targeting.
// The only thing it exposes to the UI is the reactive gameStore.

import { SceneManager } from "./SceneManager";
import { CameraRig } from "./CameraRig";
import { InputController, type InputState } from "./InputController";
import { FixedClock } from "./clock";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Spacecraft } from "../entities/Spacecraft";
import { Planet } from "../entities/Planet";
import { Star } from "../entities/Star";
import { Trail } from "../entities/Trail";
import { applyGravity } from "../physics/gravity";
import { applyArcadeFlight } from "../physics/arcadeFlight";
import { applyOrbitAssist } from "../physics/orbitAssist";
import { applyBoundary } from "../physics/boundary";
import { applySurfaceFlight } from "../physics/surfaceFlight";
import { OrbitDetector } from "../systems/OrbitDetector";
import { LaunchGuide } from "../systems/LaunchGuide";
import { SurfaceScene } from "../surface/SurfaceScene";
import { gameStore, resetGameStore } from "../state/gameStore";
import {
    ARCADE_MAX_CRUISE,
    DEEP_SPACE_MARGIN,
    FIXED_DT,
    LAUNCH_SHRINK_FLOOR,
    LAUNCH_THRUST,
    PLANET_SCALE_CLEARANCE,
    PLANET_SCALE_LERP,
    PLANET_SCALE_MIN,
    PLANET_SCALE_NEAR,
    PLANET_SCALE_RANGE,
    SUPER_CHARGE_TIME,
    SUPER_STEER,
    SURFACE_CEILING,
    SURFACE_MAX_SPEED,
    SURFACE_RADIUS,
    SURFACE_SPAWN_ALT,
} from "../constants";
import { star as starCfg, planets as planetCfgs } from "@/data/solarSystem";

const NO_INPUT: InputState = {
    pitch: 0,
    yaw: 0,
    roll: 0,
    thrust: false,
    brake: false,
    boost: false,
    land: false,
};

export class Engine {
    private readonly scene: SceneManager;
    private readonly camera: CameraRig;
    private readonly input = new InputController();
    private readonly clock = new FixedClock();
    private readonly detector = new OrbitDetector();
    private readonly guide = new LaunchGuide();

    private readonly ship = new Spacecraft();
    private readonly trail = new Trail();
    private readonly surface = new SurfaceScene();
    private readonly star: Star;
    private readonly planets: Planet[];

    // Ship space-state saved on landing, restored on take-off.
    private readonly savedPos = new THREE.Vector3();
    private readonly savedVel = new THREE.Vector3();
    private readonly savedQuat = new THREE.Quaternion();
    private surfacePlanet: Planet | null = null; // planet currently landed on
    private landHeldLast = false; // edge-detect the L key

    private readonly tailPos = new THREE.Vector3();
    private readonly fwd = new THREE.Vector3();
    private readonly launchPlanet: Planet; // first in the predetermined sequence
    private readonly launchOnly: Planet[]; // [launchPlanet], reused each launch step

    private running = false;
    private launchDwell = 0; // time spent circularized before launch completes
    private turboHeldTime = 0; // seconds turbo has been continuously held
    private superBoost = false; // hyperspace jump engaged
    private readonly rotInput: InputState = { ...NO_INPUT }; // scratch for scaled steering

    constructor(canvas: HTMLCanvasElement) {
        this.scene = new SceneManager(canvas);
        this.camera = new CameraRig(this.scene.camera);

        this.star = new Star(starCfg);
        this.scene.add(this.star.group);

        this.planets = planetCfgs.map((cfg) => {
            const p = new Planet(cfg);
            this.scene.add(p.mesh);
            return p;
        });
        this.loadPlanetModels();

        this.scene.add(this.ship.mesh);
        this.scene.add(this.trail.line);

        resetGameStore();
        gameStore.totalPlanets = this.planets.length;

        // Launch from the first planet in the sequence, sitting on its pad.
        this.launchPlanet = this.planets[0];
        this.launchOnly = [this.launchPlanet];
        const pad = this.guide.init(this.launchPlanet);
        this.ship.position.copy(pad);
        this.ship.velocity.set(0, 0, 0);
        this.guide.update(this.ship, this.launchPlanet); // orient upright on the pad

        this.trail.reset(this.tailPoint());
    }

    /** World-space point at the back of the craft (where the trail emits). */
    private tailPoint(): THREE.Vector3 {
        this.ship.forward(this.fwd);
        return this.tailPos.copy(this.ship.position).addScaledVector(this.fwd, -6);
    }

    start() {
        this.input.attach();
        this.clock.start();
        this.running = true;
        this.scene.renderer.setAnimationLoop(this.frame);
    }

    dispose() {
        this.running = false;
        this.scene.renderer.setAnimationLoop(null);
        this.input.detach();
        this.scene.dispose();
        resetGameStore();
    }

    private frame = (nowMs: number) => {
        if (!this.running) return;
        const steps = this.clock.tick(nowMs);
        const frameDt = Math.max(FIXED_DT, steps * FIXED_DT);

        // Edge-triggered L: land (while orbiting) / take off (while on a surface).
        const land = this.input.state.land;
        if (land && !this.landHeldLast) {
            if (gameStore.phase === "surface") this.exitSurface();
            else if (gameStore.phase === "flight" && gameStore.orbitingPlanetId) this.enterSurface();
        }
        this.landHeldLast = land;

        if (gameStore.phase === "launch") this.stepLaunch(steps);
        else if (gameStore.phase === "surface") this.stepSurface(steps);
        else this.stepFlight(steps);

        // Light trail streams from the tail while boosting.
        this.trail.update(this.tailPoint(), gameStore.phase === "flight" && gameStore.turbo, frameDt);

        if (gameStore.phase === "surface") {
            this.scene.renderer.render(this.surface.scene, this.scene.camera);
            return;
        }
        this.scene.render();
    };

    // ---- LAUNCH ------------------------------------------------------------

    private stepLaunch(steps: number) {
        // Only throttle is live; planets are frozen for a stable launch frame.
        const thrust = this.input.state.thrust;
        const launchInput: InputState = { ...NO_INPUT, thrust };
        let progress = gameStore.launchProgress;

        for (let i = 0; i < steps; i++) {
            progress = this.guide.update(this.ship, this.launchPlanet);
            // Thrust is throttled by the guide (backs off near the top).
            this.ship.applyThrust(launchInput, FIXED_DT, LAUNCH_THRUST * this.guide.throttle);
            const soi = applyGravity(this.ship, this.launchOnly, FIXED_DT);
            this.guide.governClimb(this.ship, this.launchPlanet); // pace the ~30s ascent
            // Circularize only near the top so the early climb stays vertical.
            if (progress >= 0.7) applyOrbitAssist(this.ship, soi, false, FIXED_DT);
            this.ship.integrate(FIXED_DT);
            this.clampToPad();

            if (this.guide.isCircularized(this.ship, this.launchPlanet)) {
                this.launchDwell += FIXED_DT;
                if (this.launchDwell >= 1.0) {
                    this.enterFlight();
                    break;
                }
            } else {
                this.launchDwell = 0;
            }
        }

        this.ship.syncMesh();
        gameStore.launchProgress = progress;
        gameStore.throttle = thrust ? 1 : 0;
        gameStore.turbo = false;
        gameStore.speed = this.ship.velocity.length();
        gameStore.distanceToSun = this.ship.position.length();

        // Shrink the pad planet as we climb to exaggerate the distance travelled.
        this.launchPlanet.setVisualScale(1 - (1 - LAUNCH_SHRINK_FLOOR) * progress);

        this.camera.updateLaunch(
            this.ship,
            this.launchPlanet,
            this.guide.up,
            Math.max(FIXED_DT, steps * FIXED_DT)
        );
    }

    /** Keep the ship from sinking through the surface while parked/thrusting up. */
    private clampToPad() {
        const rel = this.ship.position.clone().sub(this.launchPlanet.position);
        const d = rel.length();
        if (d >= this.launchPlanet.cfg.size) return;
        rel.normalize();
        this.ship.position.copy(this.launchPlanet.position).addScaledVector(rel, this.launchPlanet.cfg.size);
        const vr = this.ship.velocity.dot(rel);
        if (vr < 0) this.ship.velocity.addScaledVector(rel, -vr); // remove inward velocity
    }

    private enterFlight() {
        gameStore.phase = "flight";
        gameStore.launchProgress = 1;
        // The launch planet is now logged; its resume panel shows immediately.
        this.launchPlanet.discovered = true;
        if (!gameStore.discoveredIds.includes(this.launchPlanet.id)) {
            gameStore.discoveredIds.push(this.launchPlanet.id);
        }
        gameStore.orbitingPlanetId = this.launchPlanet.id;
        this.camera.resetForChase();
    }

    // ---- FLIGHT ------------------------------------------------------------

    private stepFlight(steps: number) {
        let outOfBounds = false;
        let turbo = false;
        let deepSpace = true;

        for (let i = 0; i < steps; i++) {
            const input = this.input.state;

            // Super boost only works in deep space — clear of every planet's SOI.
            // Approaching a planet cancels it, and you can't engage near one.
            deepSpace = this.inDeepSpace();
            if (
                this.turboHeldTime >= SUPER_CHARGE_TIME &&
                input.boost &&
                input.thrust &&
                deepSpace
            ) {
                this.superBoost = true;
            }
            if (!input.thrust || input.brake || !deepSpace) this.superBoost = false;

            // Steering is drastically limited during the jump.
            const steer = this.superBoost ? SUPER_STEER : 1;
            this.rotInput.pitch = input.pitch * steer;
            this.rotInput.yaw = input.yaw * steer;
            this.rotInput.roll = input.roll * steer;
            this.ship.applyRotation(this.rotInput, FIXED_DT); // floaty rotation

            // Arcade throttle/turbo flight: velocity follows the nose under thrust.
            turbo = applyArcadeFlight(this.ship, input, this.superBoost, FIXED_DT);

            // Charge timer: builds while turbo is held, resets otherwise.
            if (turbo) this.turboHeldTime += FIXED_DT;
            else {
                this.turboHeldTime = 0;
                this.superBoost = false;
            }

            // Gravity + auto-orbit still apply inside a planet's SOI, so coasting
            // in captures you into orbit (which reveals the resume panel).
            const soi = applyGravity(this.ship, this.planets, FIXED_DT);
            applyOrbitAssist(this.ship, soi, input.thrust, FIXED_DT);
            outOfBounds = applyBoundary(this.ship, FIXED_DT);
            this.ship.integrate(FIXED_DT);
            for (const p of this.planets) p.updatePosition(FIXED_DT);
            this.detector.update(this.ship, soi, FIXED_DT);
        }

        this.ship.syncMesh();

        gameStore.speed = this.ship.velocity.length();
        gameStore.throttle = Math.min(1, gameStore.speed / ARCADE_MAX_CRUISE);
        gameStore.turbo = turbo;
        gameStore.turboCharge = Math.min(1, this.turboHeldTime / SUPER_CHARGE_TIME);
        gameStore.superBoost = this.superBoost;
        gameStore.deepSpace = deepSpace;
        gameStore.distanceToSun = this.ship.position.length();
        gameStore.outOfBounds = outOfBounds;

        // Planets swell as you approach so they feel truly planet-sized.
        const frameDt = Math.max(FIXED_DT, steps * FIXED_DT);
        this.updatePlanetScales(frameDt);

        const next = this.nextTarget();
        gameStore.nextTargetId = next ? next.id : null;

        // While orbiting a planet, the camera locks onto THAT planet; otherwise
        // free-fly is a craft-aligned chase. The nav marker always points at the
        // next objective.
        const orbiting = gameStore.orbitingPlanetId
            ? this.planetById(gameStore.orbitingPlanetId)
            : null;

        this.camera.update(
            this.ship,
            orbiting ? orbiting.position : null,
            next ? next.position : null,
            next ? next.cfg.name : "",
            Math.max(FIXED_DT, steps * FIXED_DT)
        );
    }

    // ---- SURFACE (landing) -------------------------------------------------

    private enterSurface() {
        const planet = this.planetById(gameStore.orbitingPlanetId ?? "");
        if (!planet) return;
        this.surfacePlanet = planet;

        // Stash the space-flight state to restore on take-off.
        this.savedPos.copy(this.ship.position);
        this.savedVel.copy(this.ship.velocity);
        this.savedQuat.copy(this.ship.orientation);

        this.surface.enter(planet.cfg.color);
        this.surface.scene.add(this.ship.mesh); // reparent ship into the surface scene

        // Arrive hovering above an equator point (avoids the sphere's pole UVs).
        const spawnDir = new THREE.Vector3(1, 0, 0);
        this.ship.position.copy(spawnDir).multiplyScalar(SURFACE_RADIUS + SURFACE_SPAWN_ALT);
        this.ship.velocity.set(0, 0, 0);
        this.ship.angVel.set(0, 0, 0);

        // Orient level: up = radial, nose along a horizontal tangent.
        const tangent = new THREE.Vector3().crossVectors(spawnDir, new THREE.Vector3(0, 1, 0)).normalize();
        const look = new THREE.Matrix4().lookAt(
            this.ship.position,
            new THREE.Vector3().copy(this.ship.position).add(tangent),
            spawnDir
        );
        this.ship.orientation.setFromRotationMatrix(look);
        this.ship.syncMesh();

        gameStore.phase = "surface";
        this.camera.resetForChase();
    }

    private exitSurface() {
        this.scene.add(this.ship.mesh); // reparent back into the main (space) scene

        this.ship.position.copy(this.savedPos);
        this.ship.velocity.copy(this.savedVel);
        this.ship.orientation.copy(this.savedQuat);
        this.ship.angVel.set(0, 0, 0);
        this.ship.syncMesh();

        gameStore.phase = "flight";
        gameStore.orbitingPlanetId = this.surfacePlanet ? this.surfacePlanet.id : null;
        this.surfacePlanet = null;
        this.camera.resetForChase();
        this.trail.reset(this.tailPoint());
    }

    private stepSurface(steps: number) {
        let alt = 0;
        for (let i = 0; i < steps; i++) {
            const input = this.input.state;
            this.ship.applyRotation(input, FIXED_DT);
            alt = applySurfaceFlight(this.ship, input, FIXED_DT);
        }

        gameStore.speed = this.ship.velocity.length();
        gameStore.throttle = Math.min(1, gameStore.speed / SURFACE_MAX_SPEED);
        gameStore.turbo = false;
        gameStore.superBoost = false;
        gameStore.distanceToSun = alt; // repurposed: altitude above the ground

        if (alt > SURFACE_CEILING) {
            this.exitSurface();
            return;
        }
        this.camera.updateSurface(this.ship, Math.max(FIXED_DT, steps * FIXED_DT));
    }

    /** Next undiscovered planet in the predetermined sequence (array order). */
    private nextTarget(): Planet | null {
        for (const p of this.planets) if (!p.discovered) return p;
        return null;
    }

    /**
     * Visually swell each planet as the ship nears it (physics uses cfg.size).
     * A clearance guard keeps the scaled surface just below the ship so it never
     * engulfs you — which also makes the surface fill the view on a close dive.
     */
    private updatePlanetScales(dt: number) {
        const ease = 1 - Math.exp(-PLANET_SCALE_LERP * dt);
        for (const p of this.planets) {
            const d = this.ship.position.distanceTo(p.position);
            const r = p.cfg.size;

            // Fixed near-field enlargement, fading to MIN far away. Fixed (not
            // distance-tied) so perspective keeps growing it as you close in.
            const fadeStart = p.cfg.soi * PLANET_SCALE_RANGE;
            const fadeEnd = fadeStart * 3;
            const near = THREE.MathUtils.clamp((fadeEnd - d) / (fadeEnd - fadeStart), 0, 1);
            let target = PLANET_SCALE_MIN + (PLANET_SCALE_NEAR - PLANET_SCALE_MIN) * near;

            // Anti-clip safety only: never let the visual surface reach the ship.
            const safe = Math.max(PLANET_SCALE_MIN, (d - PLANET_SCALE_CLEARANCE) / r);
            target = Math.min(target, safe);

            const cur = p.mesh.scale.x;
            p.setVisualScale(cur + (target - cur) * ease);
        }
    }

    private planetById(id: string): Planet | null {
        return this.planets.find((p) => p.id === id) ?? null;
    }

    /**
     * Load the moon GLTF once and give every planet its own copy: cloned
     * (sharing geometry + textures), fit to the planet's size, and tinted with
     * the planet's colour so the worlds stay distinguishable.
     */
    private loadPlanetModels() {
        new GLTFLoader().load(
            "/moon/scene.gltf",
            (gltf) => {
                const src = gltf.scene;
                const box = new THREE.Box3().setFromObject(src);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                const maxDim = Math.max(size.x, size.y, size.z) || 1;

                for (const p of this.planets) {
                    const model = src.clone(true);
                    model.position.sub(center);

                    const holder = new THREE.Group();
                    holder.add(model);
                    holder.scale.setScalar((p.cfg.size * 2) / maxDim); // fit diameter to 2*size
                    holder.rotation.y = p.cfg.orbitPhase; // vary the face shown

                    const tint = new THREE.Color(p.cfg.color);
                    model.traverse((o) => {
                        const m = o as THREE.Mesh;
                        if (m.isMesh) {
                            const mat = (m.material as THREE.MeshStandardMaterial).clone();
                            mat.color.multiply(tint);
                            m.material = mat;
                        }
                    });

                    p.setModel(holder);
                }
            },
            undefined,
            (err) => console.error("Failed to load moon model", err)
        );
    }

    /** True when the ship is clear of every planet's SOI (super-boost zone). */
    private inDeepSpace(): boolean {
        for (const p of this.planets) {
            if (this.ship.position.distanceTo(p.position) < p.cfg.soi * DEEP_SPACE_MARGIN) {
                return false;
            }
        }
        return true;
    }
}
