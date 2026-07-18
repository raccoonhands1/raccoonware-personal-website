// Decides when the ship counts as "orbiting" a planet, which is what reveals
// its resume panel. Rule: stay bound (speed below local escape speed) inside a
// planet's SOI for ORBIT_DWELL seconds. Elliptical captures count — you don't
// need a perfect circle, just to be caught by the well and hang around.

import { ORBIT_DWELL } from "../constants";
import { escapeSpeed } from "../physics/gravity";
import { gameStore } from "../state/gameStore";
import type { Planet } from "../entities/Planet";
import type { Spacecraft } from "../entities/Spacecraft";

export class OrbitDetector {
    private dwell = 0;
    private activeId: string | null = null;

    /** Call once per fixed step with the SOI planet from applyGravity (or null). */
    update(ship: Spacecraft, soiPlanet: Planet | null, dt: number) {
        if (!soiPlanet) {
            this.clear();
            return;
        }

        const dist = ship.position.distanceTo(soiPlanet.position);
        const bound = ship.velocity.length() < escapeSpeed(soiPlanet, dist);

        if (!bound) {
            // Inside the SOI but on a hyperbolic (fly-by) path — not captured.
            this.dwell = 0;
            if (gameStore.orbitingPlanetId === soiPlanet.id) gameStore.orbitingPlanetId = null;
            this.activeId = soiPlanet.id;
            return;
        }

        if (this.activeId !== soiPlanet.id) {
            this.activeId = soiPlanet.id;
            this.dwell = 0;
        }
        this.dwell += dt;

        if (this.dwell >= ORBIT_DWELL && gameStore.orbitingPlanetId !== soiPlanet.id) {
            gameStore.orbitingPlanetId = soiPlanet.id;
            if (!soiPlanet.discovered) {
                soiPlanet.discovered = true;
                if (!gameStore.discoveredIds.includes(soiPlanet.id)) {
                    gameStore.discoveredIds.push(soiPlanet.id);
                }
            }
        }
    }

    private clear() {
        this.dwell = 0;
        this.activeId = null;
        if (gameStore.orbitingPlanetId !== null) gameStore.orbitingPlanetId = null;
    }
}
