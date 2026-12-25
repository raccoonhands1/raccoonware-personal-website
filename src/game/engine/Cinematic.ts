// Scroll-driven cinematic director. Replaces the old real-time flight Engine:
// instead of input + physics, a normalized scroll progress p∈[0,1] scrubs a
// scripted keyframe timeline that poses the camera and ship, and reveals each
// world's résumé panel (via gameStore) as the ship reaches it.
//
// Sequence: (0) camera head-on to the ship, tilted → (1) swing behind to reveal
// its POV with the big world to the left → (2) follow an orbit around that big
// world as the black hole + other planets appear → (3) travel to each planet,
// revealing its section → (4) spiral into orbit around the black hole (finale).
//
// It reuses all the visuals (SceneManager: bloom + lensing + starfield; the
// Spacecraft mesh; Planet meshes; BlackHole; Star) — only the driver changed.

import * as THREE from "three";
import { SceneManager } from "./SceneManager";
import { Spacecraft } from "../entities/Spacecraft";
import { Planet } from "../entities/Planet";
import { Star } from "../entities/Star";
import { BlackHole } from "../entities/BlackHole";
import { gameStore, resetGameStore } from "../state/gameStore";
import { star as starCfg, planets as planetCfgs, blackHole as blackHoleCfg } from "@/data/solarSystem";

interface Beat {
    p: number; // scroll progress at which this keyframe lands
    cam: THREE.Vector3; // camera position
    look: THREE.Vector3; // camera look-at target
    ship: THREE.Vector3; // ship position
    reveal: string | null; // résumé panel to show while near this beat
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class Cinematic {
    private readonly scene: SceneManager;
    private readonly ship = new Spacecraft();
    private readonly star: Star;
    private readonly planets: Planet[];
    private readonly blackHole = new BlackHole(blackHoleCfg);
    private readonly beats: Beat[] = [];

    private running = false;
    private lastMs = 0;
    private progress = 0; // eased, rendered progress
    private targetProgress = 0; // set from the page scroll

    private readonly _prevShip = new THREE.Vector3();
    private readonly _camPos = new THREE.Vector3();
    private readonly _camLook = new THREE.Vector3();
    private readonly _shipPos = new THREE.Vector3();
    private readonly _travel = new THREE.Vector3();
    private readonly _tmp = new THREE.Vector3();
    private readonly _lookM = new THREE.Matrix4();

    constructor(canvas: HTMLCanvasElement) {
        this.scene = new SceneManager(canvas);

        this.star = new Star(starCfg);
        this.scene.add(this.star.group);

        this.planets = planetCfgs.map((cfg) => {
            const p = new Planet(cfg);
            p.updatePosition(0); // fix its position from orbitRadius/orbitPhase
            this.scene.add(p.mesh);
            return p;
        });

        this.scene.add(this.blackHole.group);
        this.scene.registerLens(this.blackHole);
        this.scene.add(this.ship.mesh);

        resetGameStore();
        this.buildTimeline();
        this.applyBeat(0); // initial pose
    }

    /** 0..1 scroll progress from the host component. */
    setProgress(p: number) {
        this.targetProgress = Math.max(0, Math.min(1, p));
    }

    start() {
        this.running = true;
        this.lastMs = performance.now();
        this.scene.renderer.setAnimationLoop(this.frame);
    }

    dispose() {
        this.running = false;
        this.scene.renderer.setAnimationLoop(null);
        this.scene.dispose();
        resetGameStore();
    }

    // ---- timeline ----------------------------------------------------------

    private buildTimeline() {
        const P = this.planets.map((p) => p.position.clone());
        const BH = this.blackHole.position.clone();
        const start = new THREE.Vector3(1400, 0, 1500);
        this.ship.position.copy(start);
        this._prevShip.copy(start);

        // Horizontal facing toward the big first world, and its screen-right.
        const fdir = this._tmp.set(P[0].x - start.x, 0, P[0].z - start.z).normalize().clone();
        const right = new THREE.Vector3().crossVectors(fdir, WORLD_UP).normalize();

        // Ship starts facing the big world (so the head-on shot sees its nose).
        this._lookM.lookAt(start, start.clone().add(fdir), WORLD_UP);
        this.ship.orientation.setFromRotationMatrix(this._lookM);
        this.ship.syncMesh();

        const push = (
            p: number,
            cam: THREE.Vector3,
            look: THREE.Vector3,
            ship: THREE.Vector3,
            reveal: string | null = null
        ) => this.beats.push({ p, cam: cam.clone(), look: look.clone(), ship: ship.clone(), reveal });

        // 0. INTRO — camera in front of the nose, head-on with a little tilt.
        push(
            0.0,
            start.clone().addScaledVector(fdir, 46).addScaledVector(WORLD_UP, 10).addScaledVector(right, 13),
            start,
            start
        );
        // 1. REVEAL POV — swing behind + above; the big world sits ahead-left.
        push(0.09, start.clone().addScaledVector(fdir, -52).addScaledVector(WORLD_UP, 22), P[0], start);

        // 2. FOLLOW the big world's orbit — arc the ship around Education.
        const eduR = 2100,
            eduCamR = 3800,
            eduY = 320;
        for (let k = 0; k <= 3; k++) {
            const a = -0.5 + (k * 2.6) / 3;
            const ship = new THREE.Vector3(P[0].x + Math.cos(a) * eduR, eduY, P[0].z + Math.sin(a) * eduR);
            const cam = new THREE.Vector3(
                P[0].x + Math.cos(a + 0.5) * eduCamR,
                eduY + 950,
                P[0].z + Math.sin(a + 0.5) * eduCamR
            );
            push(0.17 + k * 0.05, cam, P[0], ship, "education");
        }

        // 3. TRAVEL to the other planets in order, revealing each on arrival.
        const dir = new THREE.Vector3();
        for (let i = 1; i < P.length; i++) {
            dir.subVectors(P[i], P[i - 1]).normalize();
            const ship = P[i].clone().addScaledVector(dir, -(this.planets[i].cfg.size + 320));
            const cam = ship.clone().addScaledVector(dir, -650).addScaledVector(WORLD_UP, 420);
            const p = 0.4 + (i - 1) * (0.44 / (P.length - 1));
            push(p, cam, P[i], ship, this.planets[i].id);
        }

        // 4. FINALE — spiral into an orbit around the black hole.
        const bhR = 7200,
            bhCamR = 12000,
            bhY = BH.y;
        for (let k = 0; k <= 3; k++) {
            const a = 0.3 + (k * 2.4) / 3;
            const ship = new THREE.Vector3(
                BH.x + Math.cos(a) * bhR,
                bhY + Math.sin(a * 1.3) * 500,
                BH.z + Math.sin(a) * bhR
            );
            const cam = new THREE.Vector3(
                BH.x + Math.cos(a + 0.7) * bhCamR,
                bhY + 1800,
                BH.z + Math.sin(a + 0.7) * bhCamR
            );
            push(0.86 + (k * 0.14) / 3, cam, BH, ship, this.star.id);
        }
    }

    // ---- per-frame ---------------------------------------------------------

    private frame = (nowMs: number) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (nowMs - this.lastMs) / 1000);
        this.lastMs = nowMs;

        // Ease rendered progress toward the scroll target for smooth scrubbing.
        this.progress += (this.targetProgress - this.progress) * Math.min(1, 6 * dt);
        gameStore.progress = this.progress;
        if (this.targetProgress > 0.004) gameStore.started = true;

        this.applyBeat(this.progress);
        this.blackHole.update(dt, this.scene.camera);
        this.scene.render();
    };

    /** Sample the timeline at progress p and pose the camera + ship. */
    private applyBeat(p: number) {
        const beats = this.beats;
        let i = 0;
        while (i < beats.length - 2 && p > beats[i + 1].p) i++;
        const a = beats[i];
        const b = beats[Math.min(i + 1, beats.length - 1)];
        const span = Math.max(1e-5, b.p - a.p);
        let t = Math.max(0, Math.min(1, (p - a.p) / span));
        t = t * t * (3 - 2 * t); // smoothstep

        this._camPos.lerpVectors(a.cam, b.cam, t);
        this._camLook.lerpVectors(a.look, b.look, t);
        this._shipPos.lerpVectors(a.ship, b.ship, t);

        // Reveal whichever beat we're closer to (during its dwell window).
        gameStore.revealId = t < 0.5 ? a.reveal : b.reveal;

        const cam = this.scene.camera;
        cam.position.copy(this._camPos);
        cam.up.copy(WORLD_UP);
        cam.lookAt(this._camLook);

        // Ship faces its travel direction (level); holds facing when nearly still.
        this._travel.subVectors(this._shipPos, this._prevShip);
        if (this._travel.lengthSq() > 1e-4) {
            this._tmp.copy(this._shipPos).add(this._travel);
            this._lookM.lookAt(this._shipPos, this._tmp, WORLD_UP);
            this.ship.orientation.setFromRotationMatrix(this._lookM);
        }
        this.ship.position.copy(this._shipPos);
        this.ship.syncMesh();
        this._prevShip.copy(this._shipPos);
    }
}
