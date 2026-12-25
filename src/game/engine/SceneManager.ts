// Owns the Three.js scene graph, renderer, and camera object plus the ambient
// set-dressing (starfield, low ambient light). Systems add their meshes here;
// the Engine calls render() each frame.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
    BLOOM_RADIUS,
    BLOOM_STRENGTH,
    BLOOM_THRESHOLD,
    CAM_BASE_FOV,
    STAR_COUNT,
    STAR_FIELD_RADIUS,
} from "../constants";

// A registered gravitational lens (the black hole): it wants the scene rendered
// WITHOUT it as a texture, so its shader can bend that light around the shadow.
interface LensObject {
    group: THREE.Object3D;
    setBackgroundTexture(tex: THREE.Texture): void;
}

export class SceneManager {
    readonly scene = new THREE.Scene();
    readonly camera: THREE.PerspectiveCamera;
    readonly renderer: THREE.WebGLRenderer;
    private readonly canvas: HTMLCanvasElement;
    private readonly composer: EffectComposer;
    private lens: LensObject | null = null;
    private readonly sceneRT: THREE.WebGLRenderTarget;
    private readonly _bufSize = new THREE.Vector2();

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        this.scene.background = new THREE.Color(0x05060c);

        this.camera = new THREE.PerspectiveCamera(
            CAM_BASE_FOV,
            canvas.clientWidth / Math.max(canvas.clientHeight, 1),
            1,
            130000
        );
        this.camera.position.set(0, 400, 1200);

        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.resize();

        this.scene.add(new THREE.AmbientLight(0x334455, 0.6));
        this.scene.add(this.buildStarfield());

        // Post-processing: threshold bloom so the HDR accretion disk / photon
        // ring (and the sun) glow. RenderPass -> bloom -> OutputPass (which does
        // the sRGB conversion, so the base scene still looks the same).
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        const w = this.canvas.clientWidth || window.innerWidth;
        const h = this.canvas.clientHeight || window.innerHeight;
        this.composer.addPass(
            new UnrealBloomPass(
                new THREE.Vector2(w, h),
                BLOOM_STRENGTH,
                BLOOM_RADIUS,
                BLOOM_THRESHOLD
            )
        );
        this.composer.addPass(new OutputPass());
        this.composer.setSize(w, h);

        // Offscreen target holding the scene rendered without the lens, in HDR/
        // linear to match the composer's working space.
        this.renderer.getDrawingBufferSize(this._bufSize);
        this.sceneRT = new THREE.WebGLRenderTarget(this._bufSize.x, this._bufSize.y, {
            type: THREE.HalfFloatType,
        });

        window.addEventListener("resize", this.resize);
    }

    add(obj: THREE.Object3D) {
        this.scene.add(obj);
    }

    /** Register the black hole so its background can be lensed (see render()). */
    registerLens(lens: LensObject) {
        this.lens = lens;
    }

    render() {
        // Pre-pass: render the scene WITHOUT the hole into sceneRT, then hand it
        // to the lens shader so it can bend that light. Then composite for real.
        if (this.lens) {
            this.lens.group.visible = false;
            this.renderer.setRenderTarget(this.sceneRT);
            this.renderer.render(this.scene, this.camera);
            this.renderer.setRenderTarget(null);
            this.lens.group.visible = true;
            this.lens.setBackgroundTexture(this.sceneRT.texture);
        }
        this.composer.render();
    }

    resize = () => {
        const w = this.canvas.clientWidth || window.innerWidth;
        const h = this.canvas.clientHeight || window.innerHeight;
        this.renderer.setSize(w, h, false);
        this.composer?.setSize(w, h);
        this.renderer.getDrawingBufferSize(this._bufSize);
        this.sceneRT?.setSize(this._bufSize.x, this._bufSize.y);
        this.camera.aspect = w / Math.max(h, 1);
        this.camera.updateProjectionMatrix();
    };

    dispose() {
        window.removeEventListener("resize", this.resize);
        this.composer.dispose();
        this.sceneRT.dispose();
        this.renderer.dispose();
        this.scene.traverse((o) => {
            const mesh = o as THREE.Mesh;
            mesh.geometry?.dispose?.();
            const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else mat?.dispose?.();
        });
    }

    private buildStarfield(): THREE.Points {
        const positions = new Float32Array(STAR_COUNT * 3);
        for (let i = 0; i < STAR_COUNT; i++) {
            // Random points on a large sphere shell around the system.
            const r = STAR_FIELD_RADIUS * (0.6 + Math.random() * 0.4);
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.cos(phi);
            positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false });
        return new THREE.Points(geo, mat);
    }
}
