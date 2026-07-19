// A Schwarzschild-ish black hole, adapted (in spirit) from vlwkaos/threejs-
// blackhole — that project is a full-screen relativistic ray tracer; here the
// black hole has to live inside an existing rasterized scene, so it's built
// from real meshes plus a screen-space lensing pass (see engine/Lensing.ts):
//
//   - event horizon : a perfectly black sphere (the shadow).
//   - accretion disk : an additive shader ring with a hot-inner/cool-outer
//     temperature ramp, swirling turbulence, and relativistic DOPPLER beaming
//     (the side rotating toward the camera is brighter — the Interstellar look).
//   - lensing        : handled by the post-pass, which bends the background
//     light around the shadow and paints the bright photon ring.
//
// Purely visual: it exerts no gravity (open space stays free-flight), so it
// doesn't perturb the hand-tuned orbital physics.

import * as THREE from "three";
import type { BlackHoleConfig } from "@/data/solarSystem";

const DISK_VERT = /* glsl */ `
    varying vec2 vLocal;
    void main() {
        vLocal = position.xy; // ring lies in its local XY plane
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const DISK_FRAG = /* glsl */ `
    precision highp float;
    varying vec2 vLocal;
    uniform float uTime, uInner, uOuter;
    uniform vec3 uColorHot, uColorMid, uColorCool;
    uniform vec2 uViewDirPlane; // camera direction, projected into the disk plane

    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i), b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    void main() {
        float r = length(vLocal);
        float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
        float ang = atan(vLocal.y, vLocal.x);

        // Temperature ramp: hot near the horizon, cooling outward.
        vec3 col = t < 0.5
            ? mix(uColorHot, uColorMid, t * 2.0)
            : mix(uColorMid, uColorCool, (t - 0.5) * 2.0);

        // Swirling turbulence drifting with time (reads as rotation without
        // spinning the mesh, which would fight the fixed Doppler geometry).
        float swirl = ang * 2.0 + r * 0.0016 - uTime * 1.4;
        float n = noise(vec2(swirl * 1.2, r * 0.02 - uTime * 0.6));
        n = 0.45 + 0.75 * n;
        n *= 0.7 + 0.3 * sin(ang * 40.0 + r * 0.02 - uTime * 3.0); // fine banding

        // Brightest at the inner edge, fading out.
        float radial = pow(1.0 - t, 1.6) + 0.15;

        // Relativistic Doppler beaming: the side rotating toward the camera
        // (tangent aligned with the view direction) blazes; the far side dims.
        vec2 tangent = vec2(-vLocal.y, vLocal.x) / max(r, 1e-3);
        float doppler = clamp(1.0 + 0.9 * dot(tangent, uViewDirPlane), 0.12, 2.2);

        float bright = radial * n * doppler;
        float edge = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.8, 1.0, t));
        gl_FragColor = vec4(col * bright, edge); // additive: edge gates the glow
    }
`;

export class BlackHole {
    readonly group = new THREE.Group();
    readonly position = new THREE.Vector3();
    readonly radius: number; // event-horizon (shadow) radius
    readonly lensStrength: number;

    private readonly disk: THREE.Mesh;
    private readonly diskMat: THREE.ShaderMaterial;
    private time = 0;
    private readonly _localCam = new THREE.Vector3();

    constructor(cfg: BlackHoleConfig) {
        this.radius = cfg.radius;
        this.lensStrength = cfg.lensStrength;
        this.position.fromArray(cfg.position);
        this.group.position.copy(this.position);

        // Event horizon — the black shadow. The lensing pass also cuts this hole
        // in screen space, but the mesh keeps it correct if lensing is disabled.
        const horizon = new THREE.Mesh(
            new THREE.SphereGeometry(cfg.radius, 64, 48),
            new THREE.MeshBasicMaterial({ color: 0x000000 })
        );
        this.group.add(horizon);

        // Accretion disk.
        const inner = cfg.radius * cfg.diskInner;
        const outer = cfg.radius * cfg.diskOuter;
        this.diskMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uInner: { value: inner },
                uOuter: { value: outer },
                uColorHot: { value: new THREE.Color(0xfff1c9) },
                uColorMid: { value: new THREE.Color(0xff9d3c) },
                uColorCool: { value: new THREE.Color(0x7a1e00) },
                uViewDirPlane: { value: new THREE.Vector2(1, 0) },
            },
            vertexShader: DISK_VERT,
            fragmentShader: DISK_FRAG,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
        this.disk = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 256, 8), this.diskMat);

        // Tilt the disk off face-on for a dramatic 3/4 view of the ring.
        const tilt = new THREE.Group();
        tilt.rotation.set(1.25, 0.15, 0);
        tilt.add(this.disk);
        this.group.add(tilt);
    }

    /** Advance turbulence and refresh the Doppler view direction. */
    update(dt: number, camera: THREE.Camera) {
        this.time += dt;
        this.diskMat.uniforms.uTime.value = this.time;

        // Camera position expressed in the disk's local frame → the in-plane
        // direction toward the viewer, which drives the Doppler beaming side.
        this.disk.updateWorldMatrix(true, false);
        this.disk.worldToLocal(this._localCam.copy(camera.position));
        const len = Math.hypot(this._localCam.x, this._localCam.y) || 1;
        this.diskMat.uniforms.uViewDirPlane.value.set(this._localCam.x / len, this._localCam.y / len);
    }
}
