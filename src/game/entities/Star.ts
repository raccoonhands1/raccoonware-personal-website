// The sun: a glowing sphere at the origin plus the scene's main light. It is
// the center of the world (boundary + orbits reference it) and carries the
// identity payload, but exerts no continuous pull on the ship — open space is
// free flight; only planet SOIs and the boundary spring apply forces.

import * as THREE from "three";
import type { StarConfig } from "@/data/solarSystem";

export class Star {
    readonly cfg: StarConfig;
    readonly group: THREE.Group;
    readonly position = new THREE.Vector3(0, 0, 0);
    readonly light: THREE.PointLight;

    constructor(cfg: StarConfig) {
        this.cfg = cfg;
        this.group = new THREE.Group();

        // Emissive sphere — bright regardless of lighting so it reads as a star.
        const core = new THREE.Mesh(
            new THREE.SphereGeometry(cfg.size, 48, 32),
            new THREE.MeshBasicMaterial({ color: cfg.color })
        );
        this.group.add(core);

        this.light = new THREE.PointLight(0xfff2cc, 3, 0, 0.0);
        this.group.add(this.light);
    }

    get id() {
        return this.cfg.id;
    }
}
