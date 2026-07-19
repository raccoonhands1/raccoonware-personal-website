// Owns the Three.js scene graph, renderer, and camera object plus the ambient
// set-dressing (starfield, faint orbit rings, low ambient light). Systems add
// their meshes here; the Engine calls render() each frame.

import * as THREE from "three";
import { CAM_BASE_FOV, STAR_COUNT, STAR_FIELD_RADIUS } from "../constants";
import { planets } from "@/data/solarSystem";
import { Lensing } from "./Lensing";
import type { BlackHole } from "../entities/BlackHole";

export class SceneManager {
    readonly scene = new THREE.Scene();
    readonly camera: THREE.PerspectiveCamera;
    readonly renderer: THREE.WebGLRenderer;
    private readonly canvas: HTMLCanvasElement;
    private lens: Lensing | null = null;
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
        for (const ring of this.buildOrbitRings()) this.scene.add(ring);

        window.addEventListener("resize", this.resize);
    }

    add(obj: THREE.Object3D) {
        this.scene.add(obj);
    }

    /** Route the space render through a gravitational-lensing pass for `hole`. */
    enableLensing(hole: BlackHole) {
        this.renderer.getDrawingBufferSize(this._bufSize);
        this.lens = new Lensing(hole, this._bufSize.x, this._bufSize.y);
    }

    render() {
        if (this.lens) this.lens.render(this.renderer, this.scene, this.camera);
        else this.renderer.render(this.scene, this.camera);
    }

    resize = () => {
        const w = this.canvas.clientWidth || window.innerWidth;
        const h = this.canvas.clientHeight || window.innerHeight;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / Math.max(h, 1);
        this.camera.updateProjectionMatrix();
        if (this.lens) {
            this.renderer.getDrawingBufferSize(this._bufSize);
            this.lens.setSize(this._bufSize.x, this._bufSize.y);
        }
    };

    dispose() {
        window.removeEventListener("resize", this.resize);
        this.lens?.dispose();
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

    private buildOrbitRings(): THREE.Line[] {
        return planets.map((p) => {
            const segments = 128;
            const pts: THREE.Vector3[] = [];
            for (let i = 0; i <= segments; i++) {
                const a = (i / segments) * Math.PI * 2;
                pts.push(new THREE.Vector3(Math.cos(a) * p.orbitRadius, 0, Math.sin(a) * p.orbitRadius));
            }
            const geo = new THREE.BufferGeometry().setFromPoints(pts);
            const mat = new THREE.LineBasicMaterial({ color: 0x223046 });
            return new THREE.Line(geo, mat);
        });
    }
}
