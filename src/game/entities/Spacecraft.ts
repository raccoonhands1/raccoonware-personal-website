// The player's ship — a cube (primitive milestone). Carries its own physics
// state (position, velocity, orientation). The Engine drives it each fixed
// step: rotate from input, thrust, then external forces (gravity/boundary)
// mutate `velocity` before `integrate` advances position.

import * as THREE from "three";
import { THRUST_ACCEL, TURN_ACCEL, TURN_DAMP, TURN_MAX } from "../constants";
import type { InputState } from "../engine/InputController";

const LOCAL_FORWARD = new THREE.Vector3(0, 0, -1);
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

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

        // Body: a cube, slightly stretched along its forward (-Z) axis so the
        // nose direction is readable even without textures.
        const body = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 2.6, 5.5),
            new THREE.MeshStandardMaterial({ color: 0xdfe6f0, metalness: 0.3, roughness: 0.5 })
        );
        this.mesh.add(body);

        // A small nose marker so you can tell which way is "forward".
        const nose = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 1.1, 1.1),
            new THREE.MeshStandardMaterial({ color: 0xff5a5a, emissive: 0x661111 })
        );
        nose.position.set(0, 0, -3.4);
        this.mesh.add(nose);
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
