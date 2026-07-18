// A self-contained spherical world you fly around after landing. Its own scene,
// centred on the origin, with the ship kept near radius SURFACE_RADIUS so
// coordinates stay in good float precision. Sky colour + fog fade the horizon
// to sell the planet scale; a grid texture gives a motion reference.

import * as THREE from "three";
import {
    SURFACE_FOG_FAR,
    SURFACE_FOG_NEAR,
    SURFACE_RADIUS,
} from "../constants";

export class SurfaceScene {
    readonly scene = new THREE.Scene();
    private readonly ground: THREE.Mesh;
    private readonly sky = new THREE.Color();
    private readonly sun: THREE.DirectionalLight;
    private readonly hemi: THREE.HemisphereLight;

    constructor() {
        // Ground sphere. Only the near side is ever seen; the ship rides its top.
        const grid = this.makeGridTexture();
        this.ground = new THREE.Mesh(
            new THREE.SphereGeometry(SURFACE_RADIUS, 96, 64),
            new THREE.MeshStandardMaterial({ map: grid, roughness: 0.95, metalness: 0.0 })
        );
        this.scene.add(this.ground);

        this.sun = new THREE.DirectionalLight(0xfff2e0, 2.2);
        this.sun.position.set(0.3, 1, 0.2).multiplyScalar(SURFACE_RADIUS);
        this.scene.add(this.sun);

        this.hemi = new THREE.HemisphereLight(0xbfd4ff, 0x30302a, 0.6);
        this.scene.add(this.hemi);
    }

    /** Configure the world's colours from the planet you landed on. */
    enter(color: number) {
        const base = new THREE.Color(color);

        // Ground: the planet's colour, darkened.
        (this.ground.material as THREE.MeshStandardMaterial).color
            .copy(base)
            .multiplyScalar(0.55);

        // Sky: a hazy light tint of the planet colour; fog fades to it.
        this.sky.copy(base).lerp(new THREE.Color(0xdfe8ff), 0.6);
        this.scene.background = this.sky;
        this.scene.fog = new THREE.Fog(this.sky, SURFACE_FOG_NEAR, SURFACE_FOG_FAR);

        this.hemi.color.copy(this.sky);
        this.hemi.groundColor.copy(base).multiplyScalar(0.25);
    }

    dispose() {
        this.ground.geometry.dispose();
        const mat = this.ground.material as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.dispose();
    }

    private makeGridTexture(): THREE.Texture {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#9a9a9a";
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = "#5c5c5c";
        ctx.lineWidth = 4;
        for (let i = 0; i <= 256; i += 32) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, 256);
            ctx.moveTo(0, i);
            ctx.lineTo(256, i);
            ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1600, 800);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        return tex;
    }
}
