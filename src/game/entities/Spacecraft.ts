// The player's ship. Carries its own physics state (position, velocity,
// orientation); the Engine drives it each fixed step. The visual is a GLTF
// model loaded into `mesh` (a Group) — physics never touches the model.

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { THRUST_ACCEL, TURN_ACCEL, TURN_DAMP, TURN_MAX } from "../constants";
import type { InputState } from "../engine/InputController";

const LOCAL_FORWARD = new THREE.Vector3(0, 0, -1);
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

// Model fit — tweak if the ship faces the wrong way or is the wrong size.
const SHIP_MODEL_URL = "/spaceship/scene.gltf";
const SHIP_EMISSIVE_URL = "/spaceship/textures/Ship_emissive.png";
const SHIP_MODEL_SIZE = 12; // target largest dimension in world units
const SHIP_MODEL_YAW = Math.PI; // spin about up so the nose points along -Z

export class Spacecraft {
    readonly mesh: THREE.Group;
    readonly position = new THREE.Vector3();
    readonly velocity = new THREE.Vector3();
    readonly orientation = new THREE.Quaternion();
    readonly angVel = new THREE.Vector3(); // local pitch(x)/yaw(y)/roll(z) rates, rad/s

    private readonly _forward = new THREE.Vector3();
    private readonly _tmpQ = new THREE.Quaternion();

    constructor() {
        this.mesh = new THREE.Group();

        // Lightweight placeholder shown until the GLTF finishes loading.
        const placeholder = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 2.6, 5.5),
            new THREE.MeshStandardMaterial({ color: 0xdfe6f0, metalness: 0.3, roughness: 0.5 })
        );
        this.mesh.add(placeholder);

        new GLTFLoader().load(
            SHIP_MODEL_URL,
            (gltf) => {
                const model = gltf.scene;

                // Center + scale to a consistent size, then orient so the nose
                // points along the ship's forward (-Z).
                const box = new THREE.Box3().setFromObject(model);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                model.position.sub(center);

                const holder = new THREE.Group();
                holder.add(model);
                holder.scale.setScalar(SHIP_MODEL_SIZE / Math.max(size.x, size.y, size.z));
                holder.rotation.y = SHIP_MODEL_YAW;

                // The model ships with KHR_materials_unlit (three renders it as
                // full-bright MeshBasicMaterial, ignoring lights). Convert to a
                // TOON material: cel shading keeps the cartoony flat look but the
                // shaded side snaps to solid darker tones from the sun, instead
                // of a muddy smooth gradient. Emissive map keeps the glow.
                const emissive = new THREE.TextureLoader().load(SHIP_EMISSIVE_URL);
                emissive.colorSpace = THREE.SRGBColorSpace;
                emissive.flipY = false; // match glTF UV convention

                // Shading ramp: linearly fade through many tones from the dark
                // shadow up to a flat max tone, then hold flat once fully lit.
                // So the lit side is a solid cartoony tone (like before) but the
                // shadow transition is a smooth gradient, not an instant swap.
                const DARK = 55; // darkest shadow tone
                const KNEE = 0.6; // fraction of lighting at which it reaches full bright
                const N = 64;
                const ramp = new Uint8Array(N);
                for (let i = 0; i < N; i++) {
                    const x = i / (N - 1);
                    ramp[i] = x >= KNEE ? 255 : Math.round(DARK + (255 - DARK) * (x / KNEE));
                }
                const gradientMap = new THREE.DataTexture(ramp, N, 1, THREE.RedFormat);
                gradientMap.minFilter = THREE.LinearFilter;
                gradientMap.magFilter = THREE.LinearFilter;
                gradientMap.generateMipmaps = false;
                gradientMap.needsUpdate = true;

                model.traverse((o) => {
                    const m = o as THREE.Mesh;
                    if (!m.isMesh) return;
                    const old = m.material as THREE.MeshBasicMaterial;
                    const toon = new THREE.MeshToonMaterial({
                        map: old.map ?? null,
                        color: old.color ? old.color.clone() : new THREE.Color(0xffffff),
                        gradientMap,
                        emissive: new THREE.Color(0xffffff),
                        emissiveMap: emissive,
                        emissiveIntensity: 1.2,
                        transparent: old.transparent,
                        opacity: old.opacity,
                        alphaTest: old.alphaTest,
                        side: old.side,
                    });
                    m.material = toon;
                    old.dispose();
                });

                this.mesh.remove(placeholder);
                placeholder.geometry.dispose();
                (placeholder.material as THREE.Material).dispose();
                this.mesh.add(holder);
            },
            undefined,
            (err) => console.error("Failed to load ship model", err)
        );
    }

    /** Current world-space forward (thrust) direction. */
    forward(out = this._forward): THREE.Vector3 {
        return out.copy(LOCAL_FORWARD).applyQuaternion(this.orientation).normalize();
    }

    spawn(position: THREE.Vector3, lookTarget: THREE.Vector3) {
        this.position.copy(position);
        this.velocity.set(0, 0, 0);
        // Face the ship along (lookTarget - position).
        const m = new THREE.Matrix4().lookAt(position, lookTarget, new THREE.Vector3(0, 1, 0));
        this.orientation.setFromRotationMatrix(m);
        this.syncMesh();
    }

    /**
     * WASD pitch/yaw, QE roll — floaty. Input adds angular acceleration; spin
     * carries its own momentum and only slowly damps when you let go, so the
     * vessel feels heavy and drifts to a stop rather than snapping.
     */
    applyRotation(input: InputState, dt: number) {
        this.angVel.x += input.pitch * TURN_ACCEL * dt;
        this.angVel.y += -input.yaw * TURN_ACCEL * dt;
        this.angVel.z += -input.roll * TURN_ACCEL * dt;

        // Light damping (bleed toward rest) + a hard cap on rotation rate.
        this.angVel.multiplyScalar(Math.exp(-TURN_DAMP * dt));
        this.angVel.clampLength(0, TURN_MAX);

        // Integrate the orientation by the current spin, about local axes.
        if (this.angVel.x !== 0) {
            this._tmpQ.setFromAxisAngle(AXIS_X, this.angVel.x * dt);
            this.orientation.multiply(this._tmpQ);
        }
        if (this.angVel.y !== 0) {
            this._tmpQ.setFromAxisAngle(AXIS_Y, this.angVel.y * dt);
            this.orientation.multiply(this._tmpQ);
        }
        if (this.angVel.z !== 0) {
            this._tmpQ.setFromAxisAngle(AXIS_Z, this.angVel.z * dt);
            this.orientation.multiply(this._tmpQ);
        }
        this.orientation.normalize();
    }

    /** Shift: accelerate along forward. Infinite fuel. */
    applyThrust(input: InputState, dt: number, accel = THRUST_ACCEL) {
        if (!input.thrust) return;
        this.forward();
        this.velocity.addScaledVector(this._forward, accel * dt);
    }

    integrate(dt: number) {
        this.position.addScaledVector(this.velocity, dt);
    }

    syncMesh() {
        this.mesh.position.copy(this.position);
        this.mesh.quaternion.copy(this.orientation);
    }
}
