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
import { BlackHole } from "../entities/BlackHole";
import { Trail } from "../entities/Trail";
import { applyGravity, escapeSpeed } from "../physics/gravity";
import { applyArcadeFlight } from "../physics/arcadeFlight";
import { applyOrbitAssist } from "../physics/orbitAssist";
import { applyBoundary } from "../physics/boundary";
import { applySurfaceFlight } from "../physics/surfaceFlight";
import { OrbitDetector } from "../systems/OrbitDetector";
import { SurfaceScene } from "../surface/SurfaceScene";
import { gameStore, resetGameStore } from "../state/gameStore";
import {
    ARCADE_MAX_CRUISE,
    DEEP_SPACE_MARGIN,
    FIXED_DT,
    PLANET_G,
    START_ORBIT_ALT,
    SUPER_CHARGE_TIME,
    SUPER_DECEL,
    SUPER_STEER,
    SURFACE_CEILING,
    SURFACE_MAX_SPEED,
    SURFACE_RADIUS,
    SURFACE_SPAWN_ALT,
} from "../constants";
import { star as starCfg, planets as planetCfgs, blackHole as blackHoleCfg } from "@/data/solarSystem";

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

    private readonly ship = new Spacecraft();
    private readonly trail = new Trail();
    private readonly surface = new SurfaceScene();
    private readonly star: Star;
    private readonly planets: Planet[];
    private readonly blackHole = new BlackHole(blackHoleCfg);

    // Ship space-state saved on landing, restored on take-off.
    private readonly savedPos = new THREE.Vector3();
    private readonly savedVel = new THREE.Vector3();
    private readonly savedQuat = new THREE.Quaternion();
    private surfacePlanet: Planet | null = null; // planet currently landed on
    private landHeldLast = false; // edge-detect the L key

    private readonly tailPos = new THREE.Vector3();
    private readonly fwd = new THREE.Vector3();

    private running = false;
    private turboHeldTime = 0; // seconds turbo has been continuously held
    private superBoost = false; // hyperspace jump engaged
    private superArmed = false; // decelerate back to cruise after a super boost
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

        this.scene.add(this.blackHole.group);
        this.scene.enableLensing(this.blackHole);

        this.scene.add(this.ship.mesh);
        this.scene.add(this.trail.line);

        resetGameStore();
        gameStore.totalPlanets = this.planets.length;

        this.spawnInOrbit(this.planets[0]);
        this.trail.reset(this.tailPoint());
    }

    /** Start already circling the first planet — a stable, prograde orbit. */
    private spawnInOrbit(planet: Planet) {
        planet.updatePosition(0);
        const r = planet.cfg.size * START_ORBIT_ALT;

        const radial = new THREE.Vector3(1, 0, 0);
        this.ship.position.copy(planet.position).addScaledVector(radial, r);

        const tangent = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), radial).normalize();
        const vCirc = Math.sqrt((PLANET_G * planet.cfg.mass) / r);
        this.ship.velocity.copy(tangent).multiplyScalar(vCirc);
        this.ship.angVel.set(0, 0, 0);

        const look = new THREE.Matrix4().lookAt(
            this.ship.position,
            new THREE.Vector3().copy(this.ship.position).add(tangent),
            radial
        );
        this.ship.orientation.setFromRotationMatrix(look);
        this.ship.syncMesh();

        planet.discovered = true;
        gameStore.discoveredIds.push(planet.id);
        gameStore.orbitingPlanetId = planet.id;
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

        if (gameStore.phase === "surface") this.stepSurface(steps);
        else this.stepFlight(steps);

        // Light trail streams from the tail only when the engine fires PROGRADE:
        // intensity = how aligned the nose (thrust) is with the velocity, so it
        // fades out as you tilt off your heading and shows nothing when you're
        // retro-thrusting to reverse. tailPoint() leaves the nose dir in this.fwd.
        const tail = this.tailPoint();
        let trailIntensity = 0;
        if (gameStore.phase === "flight" && this.input.state.thrust) {
            const v = this.ship.velocity;
            const spd = v.length();
            if (spd > 1e-3) trailIntensity = Math.max(0, this.fwd.dot(v) / spd);
        }
        this.trail.update(tail, trailIntensity, frameDt);

        if (gameStore.phase === "surface") {
            this.scene.renderer.render(this.surface.scene, this.scene.camera);
            return;
        }
        this.blackHole.update(frameDt, this.scene.camera); // turbulence + Doppler beaming
        this.scene.render();
    };

    // ---- FLIGHT ------------------------------------------------------------

    private stepFlight(steps: number) {
        let outOfBounds = false;
        let turbo = false;
        let deepSpace = true;
        let soi: Planet | null = null;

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

            // Post-super deceleration (isolated from gravity assists): after a
            // hyperspace jump ends, bleed the excess speed back down to cruise so
            // you don't keep the boost. Coasting gravity-assist gains (which
            // never engage super boost) are untouched.
            if (this.superBoost) {
                this.superArmed = true;
            } else if (this.superArmed) {
                const sp = this.ship.velocity.length();
                if (input.thrust) this.superArmed = false; // took manual control
                else if (sp > ARCADE_MAX_CRUISE) {
                    const ns = Math.max(ARCADE_MAX_CRUISE, sp - SUPER_DECEL * FIXED_DT);
                    this.ship.velocity.multiplyScalar(ns / sp);
                } else {
                    this.superArmed = false;
                }
            }

            // Gravity always applies inside a planet's SOI. Slow/bound coasting
            // gets circularized (auto-capture); a fast (unbound) flyby is left to
            // pure gravity so you can slingshot — a gravity assist.
            soi = applyGravity(this.ship, this.planets, FIXED_DT);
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

        // Gravity assist: inside a SOI but moving too fast to be captured — pure
        // gravity is bending your path (a slingshot).
        gameStore.gravityAssist =
            soi !== null &&
            this.ship.velocity.length() >
                escapeSpeed(soi, this.ship.position.distanceTo(soi.position));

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
