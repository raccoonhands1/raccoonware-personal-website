// Hyperspace warp streaks that wrap the vehicle and curve with your path.
//
// A cloud of stars sits in world space around the ship. Each is drawn as a
// multi-segment streak whose vertices follow the ship's recent path (scaled up)
// — so at speed the stars smear into streaks, and when you turn the streaks
// curve along the trajectory, just like the thrust trail. Brightness fades
// head-to-tail (additive) and the whole field fades in with speed.

import * as THREE from "three";
import {
    WARP_COUNT,
    WARP_FIELD_RADIUS,
    WARP_HISTORY,
    WARP_STREAK_GAIN,
} from "../constants";

const COLOR = new THREE.Color(0xbcd8ff);

export class WarpField {
    readonly group: THREE.LineSegments;

    private readonly n = WARP_COUNT;
    private readonly k = WARP_HISTORY; // path samples (=> k-1 segments per streak)
    private readonly sx = new Float32Array(WARP_COUNT); // star world positions
    private readonly sy = new Float32Array(WARP_COUNT);
    private readonly sz = new Float32Array(WARP_COUNT);
    private readonly hist = new Float32Array(WARP_HISTORY * 3); // ship path, [0]=newest
    private readonly offs = new Float32Array(WARP_HISTORY * 3); // scaled path offsets
    private readonly positions: Float32Array;
    private readonly colors: Float32Array;
    private intensity = 0;
    private seeded = false;

    constructor() {
        const segs = this.n * (this.k - 1) * 2 * 3;
        this.positions = new Float32Array(segs);
        this.colors = new Float32Array(segs);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));

        const mat = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        this.group = new THREE.LineSegments(geo, mat);
        this.group.frustumCulled = false;
    }

    /** `frac` (0..1) is how deep into the speed range we are. */
    update(shipPos: THREE.Vector3, frac: number, dt: number) {
        if (!this.seeded) this.seed(shipPos);

        // Push the ship's position into the path history (newest at index 0).
        for (let i = this.k - 1; i > 0; i--) {
            this.hist[i * 3] = this.hist[(i - 1) * 3];
            this.hist[i * 3 + 1] = this.hist[(i - 1) * 3 + 1];
            this.hist[i * 3 + 2] = this.hist[(i - 1) * 3 + 2];
        }
        this.hist[0] = shipPos.x;
        this.hist[1] = shipPos.y;
        this.hist[2] = shipPos.z;

        this.intensity += (frac - this.intensity) * Math.min(1, 10 * dt);

        // Offset of each path sample from "now", exaggerated into a streak.
        const x0 = this.hist[0];
        const y0 = this.hist[1];
        const z0 = this.hist[2];
        for (let s = 0; s < this.k; s++) {
            this.offs[s * 3] = (this.hist[s * 3] - x0) * WARP_STREAK_GAIN;
            this.offs[s * 3 + 1] = (this.hist[s * 3 + 1] - y0) * WARP_STREAK_GAIN;
            this.offs[s * 3 + 2] = (this.hist[s * 3 + 2] - z0) * WARP_STREAK_GAIN;
        }

        const r2 = WARP_FIELD_RADIUS * WARP_FIELD_RADIUS;
        const p = this.positions;
        const c = this.colors;
        const segsPer = this.k - 1;
        const inten = this.intensity;

        for (let i = 0; i < this.n; i++) {
            // Recycle stars that fall outside the cloud around the ship.
            const rx = this.sx[i] - x0;
            const ry = this.sy[i] - y0;
            const rz = this.sz[i] - z0;
            if (rx * rx + ry * ry + rz * rz > r2) this.respawn(i, x0, y0, z0);

            const bx = this.sx[i];
            const by = this.sy[i];
            const bz = this.sz[i];

            for (let seg = 0; seg < segsPer; seg++) {
                const idx = (i * segsPer + seg) * 6;
                const a = seg * 3;
                const b = (seg + 1) * 3;

                p[idx] = bx + this.offs[a];
                p[idx + 1] = by + this.offs[a + 1];
                p[idx + 2] = bz + this.offs[a + 2];
                p[idx + 3] = bx + this.offs[b];
                p[idx + 4] = by + this.offs[b + 1];
                p[idx + 5] = bz + this.offs[b + 2];

                const f0 = (1 - seg / segsPer) * inten;
                const f1 = (1 - (seg + 1) / segsPer) * inten;
                c[idx] = COLOR.r * f0;
                c[idx + 1] = COLOR.g * f0;
                c[idx + 2] = COLOR.b * f0;
                c[idx + 3] = COLOR.r * f1;
                c[idx + 4] = COLOR.g * f1;
                c[idx + 5] = COLOR.b * f1;
            }
        }

        this.group.geometry.attributes.position.needsUpdate = true;
        this.group.geometry.attributes.color.needsUpdate = true;
    }

    private seed(shipPos: THREE.Vector3) {
        for (let s = 0; s < this.k; s++) {
            this.hist[s * 3] = shipPos.x;
            this.hist[s * 3 + 1] = shipPos.y;
            this.hist[s * 3 + 2] = shipPos.z;
        }
        for (let i = 0; i < this.n; i++) this.respawn(i, shipPos.x, shipPos.y, shipPos.z);
        this.seeded = true;
    }

    /** Place star i at a random point in the sphere around (cx,cy,cz). */
    private respawn(i: number, cx: number, cy: number, cz: number) {
        const u = Math.random() * 2 - 1;
        const t = Math.random() * Math.PI * 2;
        const r = WARP_FIELD_RADIUS * Math.cbrt(Math.random());
        const s = Math.sqrt(1 - u * u);
        this.sx[i] = cx + r * s * Math.cos(t);
        this.sy[i] = cy + r * s * Math.sin(t);
        this.sz[i] = cz + r * u;
    }
}
