// The player's ship — a cube (primitive milestone). Carries its own physics
// state (position, velocity, orientation). The Engine drives it each fixed
// step: rotate from input, thrust, then external forces (gravity/boundary)
// mutate `velocity` before `integrate` advances position.

import * as THREE from "three";
import { THRUST_ACCEL, TURN_RATE } from "../constants";
import type { InputState } from "../engine/InputController";

const LOCAL_FORWARD = new THREE.Vector3(0, 0, -1);

export class Spacecraft {
    readonly mesh: THREE.Group;
    readonly position = new THREE.Vector3();
    readonly velocity = new THREE.Vector3();
    readonly orientation = new THREE.Quaternion();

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

    /** WASD pitch/yaw, QE roll — all about the ship's local axes. */
    applyRotation(input: InputState, dt: number) {
        if (input.pitch !== 0) {
            this._tmpQ.setFromAxisAngle(new THREE.Vector3(1, 0, 0), input.pitch * TURN_RATE * dt);
            this.orientation.multiply(this._tmpQ);
        }
        if (input.yaw !== 0) {
            this._tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -input.yaw * TURN_RATE * dt);
            this.orientation.multiply(this._tmpQ);
        }
        if (input.roll !== 0) {
            this._tmpQ.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -input.roll * TURN_RATE * dt);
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
