// Guided launch: the intro ascent from the first planet's surface into orbit.
// The player only controls throttle (Shift); this steers the ship on a gravity
// turn — pointing straight "up" (radially out) at the pad, then tilting toward
// the prograde (tangential) direction as it climbs — and paces the climb so the
// whole thing takes ~30s and rounds out into a clean circular orbit.
//
// Everything stays in the planets' XZ plane, which is what lets the 2D side
// camera frame the whole arc.

import * as THREE from "three";
import {
    LAUNCH_CLIMB_CAP,
    LAUNCH_TAPER_START,
    LAUNCH_TARGET_ALT,
    LAUNCH_TURN_EXP,
    PLANET_G,
} from "../constants";
import type { Planet } from "../entities/Planet";
import type { Spacecraft } from "../entities/Spacecraft";

const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class LaunchGuide {
    readonly up = new THREE.Vector3(); // fixed launch radial ("up" at the pad)
    throttle = 1; // 0..1 throttle scalar for this step (tapers near the top)

    private readonly tangent = new THREE.Vector3(); // fixed prograde direction
    private readonly facing = new THREE.Vector3();
    private readonly curUp = new THREE.Vector3();
    private readonly lookM = new THREE.Matrix4();
    private readonly origin = new THREE.Vector3();

    /** Places the ship on the pad. Returns the surface launch point. */
    init(planet: Planet): THREE.Vector3 {
        // "Up" = radially outward from the sun (the point farthest from center).
        this.up.copy(planet.position);
        if (this.up.lengthSq() < 1e-6) this.up.set(1, 0, 0);
        this.up.normalize();
        // Prograde tangent within the XZ orbital plane.
        this.tangent.crossVectors(this.up, WORLD_UP).normalize();

        return new THREE.Vector3().copy(planet.position).addScaledVector(this.up, planet.cfg.size);
    }

    /**
     * Steers the ship and updates `throttle` for one step. Returns ascent
     * progress (0..1): 0 = on the pad (pointing up), 1 = at target altitude
     * (pointing fully prograde, throttle backed off to circularize).
     */
    update(ship: Spacecraft, planet: Planet): number {
        const d = ship.position.distanceTo(planet.position);
        const rTarget = planet.cfg.size * LAUNCH_TARGET_ALT;
        const progress = THREE.MathUtils.clamp(
            (d - planet.cfg.size) / (rTarget - planet.cfg.size),
            0,
            1
        );

        // Blend facing from current radial-up to prograde as we climb.
        this.curUp.subVectors(ship.position, planet.position).normalize();
        const turn = Math.pow(progress, LAUNCH_TURN_EXP);
        this.facing
            .copy(this.curUp)
            .multiplyScalar(1 - turn)
            .addScaledVector(this.tangent, turn)
            .normalize();

        // Orient the ship so its forward (-Z) points along `facing`.
        // Matrix4.lookAt(eye, target, up): local -Z points eye -> target.
        this.lookM.lookAt(this.origin, this.facing, this.up);
        ship.orientation.setFromRotationMatrix(this.lookM);
        ship.syncMesh();

        // Back the throttle off near the top so the orbit can circularize.
        this.throttle =
            progress < LAUNCH_TAPER_START
                ? 1
                : Math.max(0, 1 - (progress - LAUNCH_TAPER_START) / (1 - LAUNCH_TAPER_START));

        return progress;
    }

    /** Cap the outward climb speed so the ascent is paced to ~30s. */
    governClimb(ship: Spacecraft, planet: Planet) {
        this.curUp.subVectors(ship.position, planet.position).normalize();
        const vr = ship.velocity.dot(this.curUp);
        if (vr > LAUNCH_CLIMB_CAP) {
            ship.velocity.addScaledVector(this.curUp, LAUNCH_CLIMB_CAP - vr);
        }
    }

    /** True once the ship is in a near-circular, bound orbit at target altitude. */
    isCircularized(ship: Spacecraft, planet: Planet): boolean {
        const d = ship.position.distanceTo(planet.position);
        if (d < planet.cfg.size * LAUNCH_TARGET_ALT * 0.9) return false;
        this.curUp.subVectors(ship.position, planet.position).normalize();
        const vRad = Math.abs(ship.velocity.dot(this.curUp));
        const speed = ship.velocity.length();
        const vCirc = Math.sqrt((PLANET_G * planet.cfg.mass) / d);
        const escape = Math.sqrt(2) * vCirc;
        return vRad < 0.4 * vCirc && speed > 0.55 * vCirc && speed < escape;
    }
}
