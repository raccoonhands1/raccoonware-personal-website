// Keyboard state for flight controls. Tracks which control keys are currently
// held so the physics step can read them each frame.
//
//   W / S  -> pitch down / up
//   A / D  -> yaw left / right
//   Q / E  -> roll left / right
//   Shift  -> accelerate
//   Ctrl   -> brake
//   Space  -> engage super boost (once charged)
//   L      -> land / take off (edge-triggered)

export interface InputState {
    pitch: number; // -1..1
    yaw: number; // -1..1
    roll: number; // -1..1
    thrust: boolean;
    brake: boolean;
    boost: boolean;
    land: boolean; // L held (the Engine edge-triggers land/takeoff from this)
}

export class InputController {
    private keys = new Set<string>();

    attach() {
        window.addEventListener("keydown", this.onKeyDown);
        window.addEventListener("keyup", this.onKeyUp);
        window.addEventListener("blur", this.onBlur);
    }

    detach() {
        window.removeEventListener("keydown", this.onKeyDown);
        window.removeEventListener("keyup", this.onKeyUp);
        window.removeEventListener("blur", this.onBlur);
        this.setCloseGuard(false);
        this.keys.clear();
    }

    get state(): InputState {
        const k = this.keys;
        const pitch = (k.has("s") ? 1 : 0) - (k.has("w") ? 1 : 0);
        const yaw = (k.has("d") ? 1 : 0) - (k.has("a") ? 1 : 0);
        const roll = (k.has("e") ? 1 : 0) - (k.has("q") ? 1 : 0);
        const brake = k.has("control");
        // Braking overrides thrust so the two never fight.
        const thrust = k.has("shift") && !brake;
        const boost = k.has("space");
        const land = k.has("l");
        return { pitch, yaw, roll, thrust, brake, boost, land };
    }

    private onKeyDown = (e: KeyboardEvent) => {
        const key = this.normalize(e);
        if (key === null) return;
        // Prevent the page scrolling / browser shortcuts stealing flight keys.
        if (key === "shift" || key === "control" || key === "space" || "wasdqe".includes(key))
            e.preventDefault();
        this.keys.add(key);
        // Ctrl+W (cut-engine chord) collides with the browser's close-tab
        // shortcut, which JS can't cancel directly. Arm a beforeunload confirm
        // only while Ctrl is held, so ordinary closes aren't nagged.
        if (key === "control") this.setCloseGuard(true);
    };

    private onKeyUp = (e: KeyboardEvent) => {
        const key = this.normalize(e);
        if (key === null) return;
        this.keys.delete(key);
        if (key === "control") this.setCloseGuard(false);
    };

    private onBlur = () => {
        this.keys.clear();
        this.setCloseGuard(false);
    };

    private guardArmed = false;

    private setCloseGuard(on: boolean) {
        if (on === this.guardArmed) return;
        this.guardArmed = on;
        if (on) window.addEventListener("beforeunload", this.onBeforeUnload);
        else window.removeEventListener("beforeunload", this.onBeforeUnload);
    }

    private onBeforeUnload = (e: BeforeUnloadEvent) => {
        e.preventDefault();
        e.returnValue = "";
    };

    private normalize(e: KeyboardEvent): string | null {
        if (e.key === "Shift") return "shift";
        if (e.key === "Control") return "control";
        if (e.key === " " || e.code === "Space") return "space";
        const lower = e.key.toLowerCase();
        if ("wasdqe".includes(lower)) return lower;
        if (lower === "l") return "l";
        return null;
    }
}
