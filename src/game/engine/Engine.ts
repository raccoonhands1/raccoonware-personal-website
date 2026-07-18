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
import { Spacecraft } from "../entities/Spacecraft";
import { Planet } from "../entities/Planet";
import { Star } from "../entities/Star";
import { applyGravity } from "../physics/gravity";
import { applyArcadeFlight } from "../physics/arcadeFlight";
import { applyOrbitAssist } from "../physics/orbitAssist";
import { applyBoundary } from "../physics/boundary";
import { OrbitDetector } from "../systems/OrbitDetector";
import { LaunchGuide } from "../systems/LaunchGuide";
import { gameStore, resetGameStore } from "../state/gameStore";
import {
    ARCADE_MAX_CRUISE,
    FIXED_DT,
    LAUNCH_RESTORE_LERP,
    LAUNCH_SHRINK_FLOOR,
    LAUNCH_THRUST,
} from "../constants";
import { star as starCfg, planets as planetCfgs } from "@/data/solarSystem";

const NO_INPUT: InputState = { pitch: 0, yaw: 0, roll: 0, thrust: false, brake: false };

export class Engine {
    private readonly scene: SceneManager;
    private readonly camera: CameraRig;
    private readonly input = new InputController();
    private readonly clock = new FixedClock();
    private readonly detector = new OrbitDetector();
    private readonly guide = new LaunchGuide();

    private readonly ship = new Spacecraft();
    private readonly star: Star;
    private readonly planets: Planet[];
    private readonly launchPlanet: Planet; // first in the predetermined sequence
    private readonly launchOnly: Planet[]; // [launchPlanet], reused each launch step

    private running = false;
    private launchDwell = 0; // time spent circularized before launch completes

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

        this.scene.add(this.ship.mesh);

        resetGameStore();
        gameStore.totalPlanets = this.planets.length;

        // Launch from the first planet in the sequence, sitting on its pad.
        this.launchPlanet = this.planets[0];
        this.launchOnly = [this.launchPlanet];
        const pad = this.guide.init(this.launchPlanet);
        this.ship.position.copy(pad);
        this.ship.velocity.set(0, 0, 0);
        this.guide.update(this.ship, this.launchPlanet); // orient upright on the pad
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

        if (gameStore.phase === "launch") this.stepLaunch(steps);
        else this.stepFlight(steps);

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

        for (let i = 0; i < steps; i++) {
            const input = this.input.state;
            this.ship.applyRotation(input, FIXED_DT); // floaty rotation
            // Arcade throttle/turbo flight: velocity follows the nose under thrust.
            turbo = applyArcadeFlight(this.ship, input, FIXED_DT);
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
        gameStore.distanceToSun = this.ship.position.length();
        gameStore.outOfBounds = outOfBounds;

        // Ease the pad planet back to full size now that we've left the launch.
        const frameDt = Math.max(FIXED_DT, steps * FIXED_DT);
        const s = this.launchPlanet.mesh.scale.x;
        if (s < 0.999) {
            const t = 1 - Math.exp(-LAUNCH_RESTORE_LERP * frameDt);
            this.launchPlanet.setVisualScale(s + (1 - s) * t);
        }

        const target = this.nextTarget();
        gameStore.nextTargetId = target ? target.id : null;

        this.camera.update(
            this.ship,
            target ? target.position : null,
            target ? target.cfg.name : "",
            Math.max(FIXED_DT, steps * FIXED_DT)
        );
    }

    /** Next undiscovered planet in the predetermined sequence (array order). */
    private nextTarget(): Planet | null {
        for (const p of this.planets) if (!p.discovered) return p;
        return null;
    }
}
