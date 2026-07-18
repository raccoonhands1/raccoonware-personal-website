// A planet on a circular orbit around the sun (in the XZ plane). Holds its
// resume payload and "discovered" flag. `mesh` is a Group container: it starts
// with a placeholder sphere, which the Engine swaps for the loaded GLTF model.
// Physics always uses cfg.size — the visuals never affect it.

import * as THREE from "three";
import type { PlanetConfig } from "@/data/solarSystem";

export class Planet {
    readonly cfg: PlanetConfig;
    readonly mesh: THREE.Group;
    readonly position = new THREE.Vector3();
    discovered = false;

    private angle: number;
    private placeholder: THREE.Mesh;

    constructor(cfg: PlanetConfig) {
        this.cfg = cfg;
        this.angle = cfg.orbitPhase;

        this.mesh = new THREE.Group();
        this.placeholder = new THREE.Mesh(
            new THREE.SphereGeometry(cfg.size, 32, 24),
            new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.85, metalness: 0.0 })
        );
        this.mesh.add(this.placeholder);

        this.updatePosition(0);
    }

    get id() {
        return this.cfg.id;
    }

    /** Swap the placeholder sphere for the loaded model (already fit to size). */
    setModel(model: THREE.Object3D) {
        this.mesh.remove(this.placeholder);
        this.placeholder.geometry.dispose();
        (this.placeholder.material as THREE.Material).dispose();
        this.mesh.add(model);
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
