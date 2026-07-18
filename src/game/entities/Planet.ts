// A planet: a sphere on a circular orbit around the sun (in the XZ plane).
// Holds its resume payload and its "discovered" flag. Position is recomputed
// each fixed step from its orbit angle.

import * as THREE from "three";
import type { PlanetConfig } from "@/data/solarSystem";

export class Planet {
    readonly cfg: PlanetConfig;
    readonly mesh: THREE.Mesh;
    readonly position = new THREE.Vector3();
    discovered = false;

    private angle: number;

    constructor(cfg: PlanetConfig) {
        this.cfg = cfg;
        this.angle = cfg.orbitPhase;

        this.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(cfg.size, 32, 24),
            new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.85, metalness: 0.0 })
        );
        this.updatePosition(0);
    }

    get id() {
        return this.cfg.id;
    }

    /** Purely-visual size multiplier (physics always uses cfg.size). */
    setVisualScale(s: number) {
        this.mesh.scale.setScalar(s);
    }

    updatePosition(dt: number) {
        this.angle += this.cfg.orbitSpeed * dt;
        this.position.set(
            Math.cos(this.angle) * this.cfg.orbitRadius,
            0,
            Math.sin(this.angle) * this.cfg.orbitRadius
        );
        this.mesh.position.copy(this.position);
    }
}
