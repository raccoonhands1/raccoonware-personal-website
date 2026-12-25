// A planet placed in the XZ plane (see solarSystem.ts for the layout). Holds its
// resume payload and "discovered" flag. `mesh` is a Group containing a simple
// 2-tone toon-shaded sphere in the planet's colour. Physics always uses cfg.size
// — the visuals never affect it.

import * as THREE from "three";
import type { PlanetConfig } from "@/data/solarSystem";

// Shared cel-shading ramp for every planet: a VERY DARK shadow band and a light
// band with a near-hard terminator between them (matches the ship's toon look).
let toonGradient: THREE.DataTexture | null = null;
function planetGradient(): THREE.DataTexture {
    if (toonGradient) return toonGradient;
    const SHADOW = 22,
        LOW = 0.48,
        HIGH = 0.54,
        N = 64;
    const ramp = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
        const x = i / (N - 1);
        if (x <= LOW) ramp[i] = SHADOW;
        else if (x >= HIGH) ramp[i] = 255;
        else ramp[i] = Math.round(SHADOW + (255 - SHADOW) * ((x - LOW) / (HIGH - LOW)));
    }
    toonGradient = new THREE.DataTexture(ramp, N, 1, THREE.RedFormat);
    toonGradient.minFilter = THREE.LinearFilter;
    toonGradient.magFilter = THREE.LinearFilter;
    toonGradient.generateMipmaps = false;
    toonGradient.needsUpdate = true;
    return toonGradient;
}

export class Planet {
    readonly cfg: PlanetConfig;
    readonly mesh: THREE.Group;
    readonly position = new THREE.Vector3();
    discovered = false;

    private angle: number;

    constructor(cfg: PlanetConfig) {
        this.cfg = cfg;
        this.angle = cfg.orbitPhase;

        this.mesh = new THREE.Group();
        this.mesh.add(
            new THREE.Mesh(
                new THREE.SphereGeometry(cfg.size, 48, 32),
                new THREE.MeshToonMaterial({ color: cfg.color, gradientMap: planetGradient() })
            )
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
