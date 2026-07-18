// Surface flight: atmospheric-style movement over the landed planet. Gravity
// pulls toward the world centre (origin of the surface scene), thrust drives
// along the nose, drag makes it controllable, and the ship can't sink through
// the ground. Orientation is handled separately (ship.applyRotation).

import * as THREE from "three";
import {
    SURFACE_CLEARANCE,
    SURFACE_DRAG,
    SURFACE_GRAVITY,
    SURFACE_MAX_SPEED,
    SURFACE_RADIUS,
    SURFACE_THRUST,
} from "../constants";
import type { InputState } from "../engine/InputController";
import type { Spacecraft } from "../entities/Spacecraft";

const facing = new THREE.Vector3();
const up = new THREE.Vector3();

/** Advances one fixed step. Returns altitude above the ground. */
export function applySurfaceFlight(ship: Spacecraft, input: InputState, dt: number): number {
    const v = ship.velocity;

    // "Up" is radially away from the world centre; gravity pulls the other way.
    up.copy(ship.position).normalize();
    v.addScaledVector(up, -SURFACE_GRAVITY * dt);

    // Thrust along the nose; brake bleeds speed hard.
    if (input.thrust) v.addScaledVector(ship.forward(facing), SURFACE_THRUST * dt);
    v.multiplyScalar(Math.exp(-(input.brake ? SURFACE_DRAG * 4 : SURFACE_DRAG) * dt));

    const speed = v.length();
    if (speed > SURFACE_MAX_SPEED) v.multiplyScalar(SURFACE_MAX_SPEED / speed);

    ship.position.addScaledVector(v, dt);

    // Ground collision: keep the ship above the surface, kill downward velocity.
    const groundR = SURFACE_RADIUS + SURFACE_CLEARANCE;
    const d = ship.position.length();
    if (d < groundR) {
        up.copy(ship.position).normalize();
        ship.position.copy(up).multiplyScalar(groundR);
        const vr = v.dot(up);
        if (vr < 0) v.addScaledVector(up, -vr); // remove into-ground velocity
    }

    ship.syncMesh();
    return ship.position.length() - SURFACE_RADIUS;
}
