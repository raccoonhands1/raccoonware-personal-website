// Hyperspace warp streaks. A cloud of points defined in camera-local space
// flies toward the viewer; each is drawn as a short line whose length grows
// with intensity, so at speed the stars stretch into radial streaks like a
// jump to lightspeed. Intensity fades in with ship speed (peaking in turbo).
//
// The geometry is kept in camera space; the owner syncs the group's transform
// to the camera each frame so the streaks always surround the viewer and align
// with the view axis.

import * as THREE from "three";
import {
    WARP_COUNT,
    WARP_FAR,
    WARP_NEAR,
    WARP_RADIUS,
    WARP_STREAK,
    WARP_TRAVEL,
} from "../constants";

export class WarpField {
    readonly group: THREE.LineSegments;
    private readonly n = WARP_COUNT;
    private readonly sx = new Float32Array(WARP_COUNT);
    private readonly sy = new Float32Array(WARP_COUNT);
    private readonly sz = new Float32Array(WARP_COUNT);
    private readonly positions = new Float32Array(WARP_COUNT * 6);
    private intensity = 0;

    constructor() {
        for (let i = 0; i < this.n; i++) this.respawn(i, true);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));

        const mat = new THREE.LineBasicMaterial({
            color: 0xbcd8ff,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        this.group = new THREE.LineSegments(geo, mat);
        this.group.frustumCulled = false;
    }

    /** Match the streak field to the camera so it wraps the viewer. */
    syncTo(camera: THREE.Camera) {
        this.group.position.copy(camera.position);
        this.group.quaternion.copy(camera.quaternion);
    }

    /** `frac` (0..1) is how deep into the speed range we are. */
    update(frac: number, dt: number) {
        this.intensity += (frac - this.intensity) * Math.min(1, 10 * dt);

        const travel = WARP_TRAVEL * (0.4 + frac) * dt;
        const streak = WARP_STREAK * this.intensity;
        const p = this.positions;

        for (let i = 0; i < this.n; i++) {
            this.sz[i] += travel; // move toward the camera (z -> 0)
            if (this.sz[i] > WARP_NEAR) this.respawn(i, false);

            const z = this.sz[i];
            const j = i * 6;
            p[j] = this.sx[i];
            p[j + 1] = this.sy[i];
            p[j + 2] = z; // head (nearer the camera)
            p[j + 3] = this.sx[i];
            p[j + 4] = this.sy[i];
            p[j + 5] = z - streak; // tail (further ahead)
        }

        this.group.geometry.attributes.position.needsUpdate = true;
        (this.group.material as THREE.LineBasicMaterial).opacity = this.intensity;
    }

    private respawn(i: number, spread: boolean) {
        const a = Math.random() * Math.PI * 2;
        const r = WARP_RADIUS * Math.sqrt(Math.random());
        this.sx[i] = Math.cos(a) * r;
        this.sy[i] = Math.sin(a) * r;
        // On init, scatter along the depth range; otherwise respawn far ahead.
        this.sz[i] = spread ? WARP_FAR + Math.random() * (WARP_NEAR - WARP_FAR) : WARP_FAR;
    }
}
