import * as THREE from "three";

export class ThreeInteractionHandler {
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private camera?: THREE.PerspectiveCamera;
    private scene?: THREE.Scene;
    private interactable: Map<THREE.Object3D, () => any> = new Map<THREE.Object3D, () => any>();
    private debug: boolean = false;

    constructor(camera: THREE.PerspectiveCamera, scene: THREE.Scene, debug: false) {
        this.configure(camera, scene);
        this.debug = debug;
    }

    configure(camera: THREE.PerspectiveCamera, scene: THREE.Scene) {
        this.camera = camera;
        this.scene = scene;

        window.addEventListener('click', this.onClick);
        window.addEventListener("pointermove", this.onPointerMove);

        return this.cleanup.bind(this);
    }

    addInteractable(obj: THREE.Mesh, fn: () => any) {
        this.interactable.set(obj, fn);
        console.log(this.interactable);
    }

    private onClick = () => {
        if (!this.camera || !this.scene) return;

        this.raycaster.setFromCamera(this.pointer, this.camera);
        const intersects = this.raycaster.intersectObjects(this.scene.children);

        for (let i = 0; i < intersects.length; i++) {
            const object = intersects[i].object as any;

            if (this.debug) object.material.color.set(0xff0000);

            if (this.interactable.has(object)) {
                const fn = this.interactable.get(object);
                if (fn) fn();


            }
        }
    }

    private onPointerMove = (event: MouseEvent) => {
        this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }

    cleanup() {
        window.removeEventListener('click', this.onClick);
        window.removeEventListener("pointermove", this.onPointerMove);
    }
}
