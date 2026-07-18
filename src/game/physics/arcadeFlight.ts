// Arcade "point and go" flight (No Man's Sky style), thrust-driven:
//
//  - Turning the ship alone changes nothing about your motion — you keep
//    drifting along your current velocity (momentum is preserved "in space").
//  - Holding Shift is what reorients you: it swings your existing momentum hard
//    toward the nose AND adds speed along it, so the new thrust direction
//    quickly takes over from the old heading.
//  - Speed is otherwise retained (no drag). Ctrl brakes.

import * as THREE from "three";
import {
    ARCADE_ACCEL,
    ARCADE_BRAKE,
    ARCADE_MAX_SPEED,
    ARCADE_REDIRECT,
} from "../constants";
import type { InputState } from "../engine/InputController";
import type { Spacecraft } from "../entities/Spacecraft";

const facing = new THREE.Vector3();
const dir = new THREE.Vector3();

export function applyArcadeFlight(ship: Spacecraft, input: InputState, dt: number) {
    ship.forward(facing);
    const v = ship.velocity;

    if (input.thrust) {
        const speed = v.length();
        if (speed > 1e-4) {
            // Swing the current momentum toward the nose (deprioritize the old
            // heading), keeping its magnitude — then add new speed along the nose.
            dir.copy(v).multiplyScalar(1 / speed);
            dir.lerp(facing, Math.min(1, ARCADE_REDIRECT * dt)).normalize();
            v.copy(dir).multiplyScalar(speed);
        }
        v.addScaledVector(facing, ARCADE_ACCEL * dt);

        const sp = v.length();
        if (sp > ARCADE_MAX_SPEED) v.multiplyScalar(ARCADE_MAX_SPEED / sp);
    }

    if (input.brake) {
        const sp = v.length();
        if (sp > 1e-6) v.multiplyScalar(Math.max(0, sp - ARCADE_BRAKE * dt) / sp);
    }

    // No thrust and no brake: velocity is left untouched — pure drift.
}
