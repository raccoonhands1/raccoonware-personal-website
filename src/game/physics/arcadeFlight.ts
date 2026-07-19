// Arcade throttle flight (KSP throttle/turbo + No Man's Sky "point and go").
//
//  - Shift accelerates up to the resting max; once you're at the cap and keep
//    holding, TURBO engages and pushes you to the turbo max.
//  - Ctrl brakes.
//  - Neither held: you coast, KEEPING your speed (space has no friction). This
//    is what lets a gravity assist's speed change actually persist.
//  - Under thrust the momentum swings toward the nose (so turning + thrust
//    commits to the new heading); coasting just drifts along your velocity.
//
// Returns whether turbo is currently engaged (for the HUD).

import * as THREE from "three";
import {
    ARCADE_ACCEL,
    ARCADE_BRAKE,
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
        // Only accelerate UP TO the cap. If you're already faster (e.g. from a
        // gravity assist), thrust doesn't clamp you back down — the boost stays.
        if (speed < cap) speed = Math.min(cap, speed + accel * dt);
    } else if (input.brake) {
        speed = Math.max(0, speed - ARCADE_BRAKE * dt);
    }
    // Otherwise coasting: speed is retained (no drag), so gravity-assist gains
    // and turbo speed persist until you brake.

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
