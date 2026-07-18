// Chase camera that trails the ship and gently frames the next unexplored
// planet (the "aim toward your next objective" behaviour). Also projects that
// target to screen space each frame so the DOM NavMarker can point at it.

import * as THREE from "three";
import {
    ARCADE_MAX_SPEED,
    CAM_BASE_FOV,
    CAM_DISTANCE,
    CAM_FOV_BOOST,
    CAM_FOV_LERP,
    CAM_HEIGHT,
    CAM_LERP,
    CAM_LOOK_LEAD,
    LAUNCH_CAM_DIST,
    LAUNCH_CAM_LERP,
} from "../constants";
import { gameStore } from "../state/gameStore";
import type { Planet } from "../entities/Planet";
import type { Spacecraft } from "../entities/Spacecraft";

const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class CameraRig {
    private readonly camera: THREE.PerspectiveCamera;
    private readonly desired = new THREE.Vector3();
    private readonly lookPoint = new THREE.Vector3();
    private readonly fwd = new THREE.Vector3();
    private readonly ndc = new THREE.Vector3();
    private readonly camSpace = new THREE.Vector3();
    private initialized = false;

    private readonly camTarget = new THREE.Vector3();
    private readonly desiredLaunch = new THREE.Vector3();

    constructor(camera: THREE.PerspectiveCamera) {
        this.camera = camera;
    }

    /**
     * 2D side view of the launch: look straight down the planets' plane (+Y) at
     * the pad, with the launch radial mapped to screen-up so the ascent reads as
     * a rocket rising and arcing into orbit.
     */
    updateLaunch(ship: Spacecraft, planet: Planet, launchUp: THREE.Vector3, dt: number) {
        gameStore.nav.visible = false;

        const dist = planet.cfg.size * LAUNCH_CAM_DIST;
        // Center the frame between the pad and the target orbit altitude.
        this.camTarget.copy(planet.position).addScaledVector(launchUp, planet.cfg.size * 1.4);
        this.desiredLaunch.copy(this.camTarget).addScaledVector(WORLD_UP, dist);

        if (!this.initialized) {
            this.camera.position.copy(this.desiredLaunch);
            this.initialized = true;
        } else {
            const t = 1 - Math.exp(-LAUNCH_CAM_LERP * dt);
            this.camera.position.lerp(this.desiredLaunch, t);
        }

        // Radial-up points to the top of the screen; keeps the ship visible too.
        this.camera.up.copy(launchUp);
        this.lookPoint.copy(this.camTarget).lerp(ship.position, 0.15);
        this.camera.lookAt(this.lookPoint);

        // No speed-warp during the calm guided ascent.
        this.easeFov(CAM_BASE_FOV, dt);
    }

    /** Reset so the next chase-cam update snaps cleanly (used at phase change). */
    resetForChase() {
        this.initialized = false;
        this.camera.up.copy(WORLD_UP);
    }

    update(ship: Spacecraft, targetPos: THREE.Vector3 | null, targetName: string, dt: number) {
        // View direction = straight at the next target planet (so it sits dead
        // ahead in frame), falling back to the ship's nose when nothing is left.
        if (targetPos) this.fwd.subVectors(targetPos, ship.position).normalize();
        else ship.forward(this.fwd);

        // Sit behind the ship along that view axis, lifted along world up, so the
        // ship is in the foreground and the target is centered beyond it.
        this.desired
            .copy(ship.position)
            .addScaledVector(this.fwd, -CAM_DISTANCE)
            .addScaledVector(WORLD_UP, CAM_HEIGHT);

        if (!this.initialized) {
            this.camera.position.copy(this.desired);
            this.initialized = true;
        } else {
            // Exponential smoothing toward the desired position.
            const t = 1 - Math.exp(-CAM_LERP * dt);
            this.camera.position.lerp(this.desired, t);
        }

        // Look along the view axis, past the ship toward the target.
        this.lookPoint.copy(ship.position).addScaledVector(this.fwd, CAM_LOOK_LEAD);
        this.camera.lookAt(this.lookPoint);

        // Widen FOV with speed for a warp/"going fast" rush.
        const speedFrac = Math.min(1, gameStore.speed / ARCADE_MAX_SPEED);
        this.easeFov(CAM_BASE_FOV + CAM_FOV_BOOST * speedFrac, dt);

        this.updateNavMarker(targetPos, targetName, ship.position);
    }

    private easeFov(targetFov: number, dt: number) {
        const t = 1 - Math.exp(-CAM_FOV_LERP * dt);
        this.camera.fov += (targetFov - this.camera.fov) * t;
        this.camera.updateProjectionMatrix();
    }

    private updateNavMarker(targetPos: THREE.Vector3 | null, name: string, shipPos: THREE.Vector3) {
        const nav = gameStore.nav;
        if (!targetPos) {
            nav.visible = false;
            return;
        }
        nav.visible = true;
        nav.name = name;
        nav.distance = shipPos.distanceTo(targetPos);

        // Camera-space z<0 is in front of the camera.
        this.camSpace.copy(targetPos).applyMatrix4(this.camera.matrixWorldInverse);
        const inFront = this.camSpace.z < 0;

        this.ndc.copy(targetPos).project(this.camera); // valid when in front
        if (inFront) {
            nav.onScreen =
                this.ndc.x >= -1 && this.ndc.x <= 1 && this.ndc.y >= -1 && this.ndc.y <= 1;
            nav.x = (this.ndc.x + 1) / 2;
            nav.y = (1 - this.ndc.y) / 2;
            nav.angle = Math.atan2(this.ndc.y, this.ndc.x);
        } else {
            // Behind the camera: project() mirrors coords, so flip for a sane arrow.
            nav.onScreen = false;
            nav.x = (-this.ndc.x + 1) / 2;
            nav.y = (this.ndc.y + 1) / 2;
            nav.angle = Math.atan2(-this.ndc.y, -this.ndc.x);
        }
    }
}
