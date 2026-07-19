// Newtonian throttle flight (KSP-style thrust with real momentum).
//
//  - Shift fires the engine along the NOSE, adding to the velocity VECTOR.
//    Thrusting opposite your drift genuinely decelerates you through zero and
//    back up the other way (250 -> 0 -> -250) — no instant redirect. Turning
//    then thrusting takes real time to reverse your heading.
//  - Once you're at the cruise cap and keep holding, TURBO raises the cap.
//  - Ctrl brakes (retro-thrust along velocity, easing to a dead stop).
//  - Neither held: you coast, KEEPING your velocity (space has no friction).
//    This is what lets a gravity assist's speed change actually persist.
//
// The speed cap only limits the engine — it never bleeds off momentum you
// already have, so a gravity-assist overspeed survives (you just can't add to
// it under power until you've slowed below the cap).
//
// Returns whether turbo is currently engaged (for the HUD).

import * as THREE from "three";
import {
    ARCADE_ACCEL,
    ARCADE_BRAKE,
    ARCADE_MAX_CRUISE,
    ARCADE_MAX_TURBO,
    SUPER_ACCEL,
    SUPER_MAX_SPEED,
} from "../constants";
import type { InputState } from "../engine/InputController";
import type { Spacecraft } from "../entities/Spacecraft";

const facing = new THREE.Vector3();

export function applyArcadeFlight(
    ship: Spacecraft,
    input: InputState,
    superBoost: boolean,
    dt: number
): boolean {
    ship.forward(facing);
    const v = ship.velocity;
    const speed = v.length();

    // Turbo: holding Shift once you're already at (or above) the cruise cap.
    const turbo = input.thrust && speed >= ARCADE_MAX_CRUISE - 0.5;

    if (input.thrust) {
        const cap = superBoost ? SUPER_MAX_SPEED : turbo ? ARCADE_MAX_TURBO : ARCADE_MAX_CRUISE;
        const accel = superBoost ? SUPER_ACCEL : ARCADE_ACCEL;

        // Real Newtonian thrust: push the engine's acceleration along the nose
        // onto the velocity VECTOR. This is the whole point — reversing takes
        // real momentum, so a flipped 180 slows you to a stop before you build
        // speed the other way.
        v.addScaledVector(facing, accel * dt);

        // Speed cap that never fights momentum you already carry: if this push
        // sped you up PAST the cap, clamp back — but never below the speed you
        // came in with, so a gravity-assist overspeed is preserved. Retro-thrust
        // (which slows you) is never clamped, so you can always decelerate.
        const newSpeed = v.length();
        const limit = Math.max(cap, speed);
        if (newSpeed > limit) v.multiplyScalar(limit / newSpeed);
    } else if (input.brake) {
        // Retro-thrust opposite the current velocity, easing to a dead stop.
        const ns = Math.max(0, speed - ARCADE_BRAKE * dt);
        if (ns < 1e-4) v.set(0, 0, 0);
        else v.multiplyScalar(ns / speed);
    }
    // Otherwise coasting: velocity is untouched (no drag), so gravity-assist
    // gains and turbo speed persist until you thrust against them or brake.

    return turbo;
}
