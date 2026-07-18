// Orbit-capture assist — the thing that makes orbiting *easy* despite there
// being no brake key. While you're COASTING inside a planet's SOI, it bleeds
// off the radial (approach/recession) part of your velocity and eases the
// tangential part toward the local circular-orbit speed. Net effect: fly into a
// well, let go of thrust, and you fall into a clean circle within a couple of
// seconds — even if you arrived fast or head-on.
//
// It only runs when NOT thrusting, so holding Shift is still full manual
// control (you can always burn your way out of an orbit).

import * as THREE from "three";
import { PLANET_G, RADIAL_DAMP, TANGENTIAL_EASE } from "../constants";
import type { Planet } from "../entities/Planet";
import type { Spacecraft } from "../entities/Spacecraft";

const n = new THREE.Vector3(); // radial outward (planet -> ship)
const vTan = new THREE.Vector3(); // tangential velocity component
const desired = new THREE.Vector3(); // target tangential velocity
const up = new THREE.Vector3(0, 1, 0);

export function applyOrbitAssist(
    ship: Spacecraft,
    planet: Planet | null,
    thrusting: boolean,
    dt: number
) {
    if (!planet || thrusting) return;

    n.subVectors(ship.position, planet.position);
    const d = n.length();
    if (d < 1e-3) return;
    n.multiplyScalar(1 / d);

    const v = ship.velocity;
    const vRadMag = v.dot(n);
    vTan.copy(v).addScaledVector(n, -vRadMag); // v minus its radial part

    // Damp the radial component -> kills approach/escape speed, circularizes.
    const newRadMag = vRadMag * Math.exp(-RADIAL_DAMP * dt);

    // Ease tangential speed toward the circular-orbit speed at this radius.
    const vCirc = Math.sqrt((PLANET_G * planet.cfg.mass) / d);
    const tanSpeed = vTan.length();
    if (tanSpeed < 1e-3) {
        // Head-on approach: no tangential motion yet — inject an orbit direction.
        desired.crossVectors(n, Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up);
        desired.normalize().multiplyScalar(vCirc);
    } else {
        desired.copy(vTan).multiplyScalar(vCirc / tanSpeed);
    }
    const e = Math.min(1, TANGENTIAL_EASE * dt);
    vTan.lerp(desired, e);

    // Recompose velocity from the damped radial + eased tangential parts.
    v.copy(n).multiplyScalar(newRadMag).add(vTan);
}
