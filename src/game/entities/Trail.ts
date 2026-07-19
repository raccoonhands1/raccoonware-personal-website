// A small glowing light trail streamed from the back of the ship while the
// engine fires PROGRADE (thrusting along the way you're actually moving).
// It's a world-space polyline of the tail's recent positions, brightest at the
// head and fading to black (additive blending) toward the tail. A `strength`
// value eases the whole thing in/out; the caller passes an intensity that drops
// as the thrust direction tilts away from the velocity (0 when retro-thrusting).

import * as THREE from "three";

const HEAD_COLOR = new THREE.Color(0x8fe6ff); // hot cyan-white boost plasma

export class Trail {
    readonly line: THREE.Line;
    private readonly n: number;
    private readonly positions: Float32Array;
    private readonly colors: Float32Array;
    private strength = 0; // 0..1 fade in/out
    private seeded = false;

    constructor(points = 48) {
        this.n = points;
        this.positions = new Float32Array(points * 3);
        this.colors = new Float32Array(points * 3);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));

        const mat = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        this.line = new THREE.Line(geo, mat);
        this.line.frustumCulled = false; // trail can extend beyond the ship's bounds
    }

    /** Snap the whole trail onto a point (used on spawn / phase change). */
    reset(tail: THREE.Vector3) {
        for (let i = 0; i < this.n; i++) {
            this.positions[i * 3] = tail.x;
            this.positions[i * 3 + 1] = tail.y;
            this.positions[i * 3 + 2] = tail.z;
        }
        this.seeded = true;
        this.strength = 0;
        this.line.geometry.attributes.position.needsUpdate = true;
    }

    /**
     * Advance the trail by one render frame. `intensity` (0..1) is how hard the
     * exhaust should show: full when thrusting along your heading, fading to 0
     * as the thrust tilts away from your velocity (retro-thrust draws nothing).
     */
    update(tail: THREE.Vector3, intensity: number, dt: number) {
        if (!this.seeded) this.reset(tail);

        // Ease strength toward the target so the trail fades in/out smoothly.
        const target = Math.max(0, Math.min(1, intensity));
        this.strength += (target - this.strength) * Math.min(1, 8 * dt);

        // Shift the history back one slot and insert the new tail at the head.
        const p = this.positions;
        for (let i = this.n - 1; i > 0; i--) {
            p[i * 3] = p[(i - 1) * 3];
            p[i * 3 + 1] = p[(i - 1) * 3 + 1];
            p[i * 3 + 2] = p[(i - 1) * 3 + 2];
        }
        p[0] = tail.x;
        p[1] = tail.y;
        p[2] = tail.z;

        // Brightness fades head -> tail, scaled by the overall strength.
        const c = this.colors;
        for (let i = 0; i < this.n; i++) {
            const f = (1 - i / (this.n - 1)) * this.strength;
            c[i * 3] = HEAD_COLOR.r * f;
            c[i * 3 + 1] = HEAD_COLOR.g * f;
            c[i * 3 + 2] = HEAD_COLOR.b * f;
        }

        this.line.geometry.attributes.position.needsUpdate = true;
        this.line.geometry.attributes.color.needsUpdate = true;
    }
}
