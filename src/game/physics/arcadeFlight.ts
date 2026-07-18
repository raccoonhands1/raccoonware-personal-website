// Arcade throttle flight (KSP throttle/turbo + No Man's Sky "point and go").
//
//  - Shift accelerates up to the resting max; once you're at the cap and keep
//    holding, TURBO engages and pushes you to the turbo max.
//  - Ctrl brakes.
//  - Neither held: you coast, keeping your speed — except any turbo overspeed
//    bleeds back down to the resting max.
//  - Under thrust the momentum swings toward the nose (so turning + thrust
//    commits to the new heading); coasting just drifts along your velocity.
//
// Returns whether turbo is currently engaged (for the HUD).

import * as THREE from "three";
import {
    ARCADE_ACCEL,
    ARCADE_BRAKE,
    ARCADE_DECEL,
    ARCADE_MAX_CRUISE,
    ARCADE_MAX_TURBO,
    ARCADE_REDIRECT,
    SUPER_ACCEL,
    SUPER_MAX_SPEED,
} from "../constants";
import type { InputState } from "../engine/InputController";
import type { Spacecraft } from "../entities/Spacecraft";

const facing = new THREE.Vector3();
const dir = new THREE.Vector3();

export function applyArcadeFlight(
    ship: Spacecraft,
    input: InputState,
    superBoost: boolean,
    dt: number
): boolean {
    ship.forward(facing);
    const v = ship.velocity;
    let speed = v.length();

    // Turbo: holding Shift once you're already at (or above) the cruise cap.
    const turbo = input.thrust && speed >= ARCADE_MAX_CRUISE - 0.5;

    if (input.thrust) {
        const cap = superBoost ? SUPER_MAX_SPEED : turbo ? ARCADE_MAX_TURBO : ARCADE_MAX_CRUISE;
        const accel = superBoost ? SUPER_ACCEL : ARCADE_ACCEL;
        speed = Math.min(cap, speed + accel * dt);
    } else if (input.brake) {
        speed = Math.max(0, speed - ARCADE_BRAKE * dt);
    } else if (speed > ARCADE_MAX_CRUISE) {
        // Coasting above the resting max: bleed the turbo overspeed away.
        speed = Math.max(ARCADE_MAX_CRUISE, speed - ARCADE_DECEL * dt);
    }
    // Otherwise coasting at/below cruise: speed is retained.

    if (speed < 1e-4) {
        v.set(0, 0, 0);
        return false;
    }

    if (v.lengthSq() > 1e-8) dir.copy(v).multiplyScalar(1 / v.length());
    else dir.copy(facing);

    // Under thrust, swing momentum toward the nose; coasting/braking drifts.
    if (input.thrust) dir.lerp(facing, Math.min(1, ARCADE_REDIRECT * dt)).normalize();

    v.copy(dir).multiplyScalar(speed);
    return turbo;
}
