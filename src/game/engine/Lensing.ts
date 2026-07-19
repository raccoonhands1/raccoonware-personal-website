// Screen-space gravitational lensing for the black hole. The vlwkaos reference
// integrates photon geodesics per-pixel over the whole frame; that can't wrap a
// rasterized scene, so this is the pragmatic approximation used by most drop-in
// three.js black holes: render the scene to a texture, then a full-screen pass
// bends the sampled background radially inward around the hole's projected
// centre (deflection ~ 1/distance, vanishing far away), cuts the black shadow,
// and paints the bright photon ring at the shadow edge.

import * as THREE from "three";
import type { BlackHole } from "../entities/BlackHole";

const VERT = /* glsl */ `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0); // full-screen triangle/quad in clip space
    }
`;

const FRAG = /* glsl */ `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uScene;
    uniform vec2 uCenter;      // hole centre in UV
    uniform float uRadius;     // apparent shadow radius (UV, y-units)
    uniform float uAspect;
    uniform float uStrength;   // 0 when the hole is off-screen / behind camera
    uniform vec3 uRingColor;
    uniform float uRingStrength;

    void main() {
        vec2 p = vUv;
        vec2 d = p - uCenter;
        d.x *= uAspect;               // aspect-correct so distances are circular
        float dist = length(d);
        vec2 dir = d / max(dist, 1e-5);
        float rs = uRadius;

        // Deflection: strong near the shadow, easing to nothing far away. Clamped
        // so pixels right at the edge don't smear across the whole frame.
        float bend = min(uStrength * rs * rs / (dist + rs * 0.15), 0.35);
        vec2 off = -dir * bend;
        off.x /= uAspect;
        vec2 uv = clamp(p + off, 0.001, 0.999);

        vec3 col = dist < rs ? vec3(0.0) : texture2D(uScene, uv).rgb; // shadow = black

        // Photon ring: a bright rim hugging the shadow boundary.
        float ring = smoothstep(rs * 1.35, rs * 1.02, dist) * smoothstep(rs * 0.85, rs, dist);
        col += uRingColor * ring * uRingStrength;

        gl_FragColor = vec4(col, 1.0);
    }
`;

export class Lensing {
    private readonly rt: THREE.WebGLRenderTarget;
    private readonly fsScene = new THREE.Scene();
    private readonly fsCamera = new THREE.Camera();
    private readonly mat: THREE.ShaderMaterial;

    private readonly _view = new THREE.Vector3();
    private readonly _ndcC = new THREE.Vector3();
    private readonly _ndcE = new THREE.Vector3();
    private readonly _up = new THREE.Vector3();
    private readonly _edge = new THREE.Vector3();

    constructor(private readonly hole: BlackHole, width: number, height: number) {
        this.rt = new THREE.WebGLRenderTarget(width, height);
        // Store display-ready colour so the pass-through pass needs no re-encode.
        this.rt.texture.colorSpace = THREE.SRGBColorSpace;

        this.mat = new THREE.ShaderMaterial({
            uniforms: {
                uScene: { value: null },
                uCenter: { value: new THREE.Vector2(0.5, 0.5) },
                uRadius: { value: 0.1 },
                uAspect: { value: width / height },
                uStrength: { value: 0 },
                uRingColor: { value: new THREE.Color(0xffe6b0) },
                uRingStrength: { value: 0 },
            },
            vertexShader: VERT,
            fragmentShader: FRAG,
            depthTest: false,
            depthWrite: false,
        });

        const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
        quad.frustumCulled = false;
        this.fsScene.add(quad);
    }

    setSize(width: number, height: number) {
        this.rt.setSize(width, height);
        this.mat.uniforms.uAspect.value = width / height;
    }

    render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
        camera.updateMatrixWorld();

        // Project the hole to the screen and estimate its apparent radius from a
        // point one horizon-radius "up" (camera up) from the centre.
        this._view.copy(this.hole.position).applyMatrix4(camera.matrixWorldInverse);
        const inFront = this._view.z < 0;

        this._ndcC.copy(this.hole.position).project(camera);
        this._up.setFromMatrixColumn(camera.matrixWorld, 1);
        this._edge.copy(this.hole.position).addScaledVector(this._up, this.hole.radius);
        this._ndcE.copy(this._edge).project(camera);

        const u = this.mat.uniforms;
        u.uCenter.value.set(this._ndcC.x * 0.5 + 0.5, this._ndcC.y * 0.5 + 0.5);
        u.uRadius.value = Math.max(1e-4, Math.abs(this._ndcE.y - this._ndcC.y) * 0.5);
        u.uStrength.value = inFront ? this.hole.lensStrength : 0;
        u.uRingStrength.value = inFront ? 1 : 0;

        // Pass 1: the scene into the offscreen target.
        renderer.setRenderTarget(this.rt);
        renderer.render(scene, camera);

        // Pass 2: the lensing shader to the screen.
        renderer.setRenderTarget(null);
        u.uScene.value = this.rt.texture;
        renderer.render(this.fsScene, this.fsCamera);
    }

    dispose() {
        this.rt.dispose();
        this.mat.dispose();
        (this.fsScene.children[0] as THREE.Mesh).geometry.dispose();
    }
}
