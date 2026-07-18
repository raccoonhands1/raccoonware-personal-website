// Chase camera that trails the ship and gently frames the next unexplored
// planet (the "aim toward your next objective" behaviour). Also projects that
// target to screen space each frame so the DOM NavMarker can point at it.

import * as THREE from "three";
import {
    ARCADE_MAX_TURBO,
    CAM_BASE_FOV,
    CAM_DISTANCE,
    CAM_FOV_BOOST,
    CAM_FOV_LERP,
    CAM_HEIGHT,
    CAM_LERP,
    CAM_LOOK_LEAD,
    CAM_UP_LERP,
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
    private readonly up = new THREE.Vector3(0, 1, 0);
    private readonly targetUp = new THREE.Vector3(0, 1, 0);
    private readonly ndc = new THREE.Vector3();
    private readonly camSpace = new THREE.Vector3();
    private initialized = false;

    private readonly desiredLaunch = new THREE.Vector3();

    constructor(camera: THREE.PerspectiveCamera) {
        this.camera = camera;
    }

    /**
     * 2D side view of the launch: look straight down the planets' plane (+Y) at
     * the pad, with the launch radial mapped to screen-up so the ascent reads as
     * a rocket rising and arcing into orbit.
     */
    updateLaunch(ship: Spacecraft, _planet: Planet, launchUp: THREE.Vector3, dt: number) {
        gameStore.nav.visible = false;

        // Zoom in on the ship and FOLLOW it up: camera sits a fixed distance to
        // the side (down the orbital plane), tracking the ship as it climbs so
        // the planet recedes below and the takeoff reads close and fast.
        this.desiredLaunch.copy(ship.position).addScaledVector(WORLD_UP, LAUNCH_CAM_DIST);

        if (!this.initialized) {
            this.camera.position.copy(this.desiredLaunch);
            this.initialized = true;
        } else {
            const t = 1 - Math.exp(-LAUNCH_CAM_LERP * dt);
            this.camera.position.lerp(this.desiredLaunch, t);
        }

        // Radial-up points to the top of the screen; look at the ship.
        this.camera.up.copy(launchUp);
        this.camera.lookAt(ship.position);

        // No speed-warp during the calm guided ascent.
        this.easeFov(CAM_BASE_FOV, dt);
    }

    /** Reset so the next chase-cam update snaps cleanly (used at phase change). */
    resetForChase() {
        this.initialized = false;
        this.camera.up.copy(WORLD_UP);
    }

    /**
     * @param orbitPos  when set (orbiting), the camera focuses on that planet;
     *                  otherwise it's a craft-aligned free-fly chase.
     * @param navPos/navName  the next objective, for the DOM nav marker.
     */
    update(
        ship: Spacecraft,
        orbitPos: THREE.Vector3 | null,
        navPos: THREE.Vector3 | null,
        navName: string,
        dt: number
    ) {
        if (orbitPos) {
            // Orbit focus: look at the planet you're circling, world up.
            this.fwd.subVectors(orbitPos, ship.position).normalize();
            this.targetUp.copy(WORLD_UP);
        } else {
            // Free fly: bolt the camera to the craft — look along the nose, with
            // the craft's top as screen-up, so pitch/roll read like a flight
            // stick (S pulls up, W pushes down, Q/E bank the view).
            ship.forward(this.fwd);
            this.targetUp.set(0, 1, 0).applyQuaternion(ship.orientation).normalize();
        }

        // Ease the up-vector toward its target so roll (Q/E) lags a little
        // behind the craft instead of snapping 1:1.
        if (!this.initialized) this.up.copy(this.targetUp);
        else this.up.lerp(this.targetUp, 1 - Math.exp(-CAM_UP_LERP * dt)).normalize();

        // Sit behind and above the ship along the current view/up axes.
        this.desired
            .copy(ship.position)
            .addScaledVector(this.fwd, -CAM_DISTANCE)
            .addScaledVector(this.up, CAM_HEIGHT);

        if (!this.initialized) {
            this.camera.position.copy(this.desired);
            this.initialized = true;
        } else {
            const t = 1 - Math.exp(-CAM_LERP * dt);
            this.camera.position.lerp(this.desired, t);
        }

        // camera.up drives the roll of the view; look ahead along the view axis.
        this.camera.up.copy(this.up);
        this.lookPoint.copy(ship.position).addScaledVector(this.fwd, CAM_LOOK_LEAD);
        this.camera.lookAt(this.lookPoint);

        // Widen FOV with speed for a warp/"going fast" rush.
        const speedFrac = Math.min(1, gameStore.speed / ARCADE_MAX_TURBO);
        this.easeFov(CAM_BASE_FOV + CAM_FOV_BOOST * speedFrac, dt);

        this.updateNavMarker(navPos, navName, ship.position);
    }

    /** Surface chase: follow the ship with "up" pinned to the planet radial. */
    updateSurface(ship: Spacecraft, dt: number) {
        gameStore.nav.visible = false;

        ship.forward(this.fwd);
        this.targetUp.copy(ship.position).normalize(); // radial away from centre

        if (!this.initialized) this.up.copy(this.targetUp);
        else this.up.lerp(this.targetUp, 1 - Math.exp(-CAM_UP_LERP * dt)).normalize();

        this.desired
            .copy(ship.position)
            .addScaledVector(this.fwd, -CAM_DISTANCE)
            .addScaledVector(this.up, CAM_HEIGHT);

        if (!this.initialized) {
            this.camera.position.copy(this.desired);
            this.initialized = true;
        } else {
            this.camera.position.lerp(this.desired, 1 - Math.exp(-CAM_LERP * dt));
        }

        this.camera.up.copy(this.up);
        this.lookPoint.copy(ship.position).addScaledVector(this.fwd, CAM_LOOK_LEAD);
        this.camera.lookAt(this.lookPoint);

        this.easeFov(CAM_BASE_FOV, dt);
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
