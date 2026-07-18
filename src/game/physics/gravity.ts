// SOI-based "patched conics, lite". The ship is pulled by at most one body at a
// time: the nearest planet whose sphere of influence currently contains it.
// Open space (no SOI) is force-free drift. This is what makes settling into a
// planet's orbit easy and predictable.

import * as THREE from "three";
import { PLANET_G } from "../constants";
import type { Planet } from "../entities/Planet";
import type { Spacecraft } from "../entities/Spacecraft";

const dir = new THREE.Vector3();

/**
 * Applies the dominant planet's gravity to the ship for one step.
 * Returns the planet whose SOI the ship is in (or null in open space) so the
 * orbit detector can reason about capture.
 */
export function applyGravity(ship: Spacecraft, planets: Planet[], dt: number): Planet | null {
    let soi: Planet | null = null;
    let bestDist = Infinity;

    for (const p of planets) {
        const d = ship.position.distanceTo(p.position);
        if (d < p.cfg.soi && d < bestDist) {
            bestDist = d;
            soi = p;
        }
    }

    if (soi) {
        // Clamp distance to the planet surface so the accel can't blow up.
        const d = Math.max(bestDist, soi.cfg.size);
        const a = (PLANET_G * soi.cfg.mass) / (d * d);
        dir.subVectors(soi.position, ship.position).normalize();
        ship.velocity.addScaledVector(dir, a * dt);
    }

    return soi;
}

/** Escape speed from a planet at the ship's current distance. */
export function escapeSpeed(planet: Planet, dist: number): number {
    const d = Math.max(dist, planet.cfg.size);
    return Math.sqrt((2 * PLANET_G * planet.cfg.mass) / d);
}
