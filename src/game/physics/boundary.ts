// The "don't fly off into the void" spring. Once the ship passes BOUNDARY_R
// from the sun, a gentle inward acceleration grows with how far past it went —
// fightable with thrust, but it always draws you home if you let go.

import * as THREE from "three";
import { BOUNDARY_R, BOUNDARY_K } from "../constants";
import type { Spacecraft } from "../entities/Spacecraft";

const inward = new THREE.Vector3();

/** Returns true while the spring is active (ship is beyond the boundary). */
export function applyBoundary(ship: Spacecraft, dt: number): boolean {
    const dist = ship.position.length();
    if (dist <= BOUNDARY_R) return false;

    const a = BOUNDARY_K * (dist - BOUNDARY_R);
    inward.copy(ship.position).normalize().multiplyScalar(-1); // point toward the sun
    ship.velocity.addScaledVector(inward, a * dt);
    return true;
}
