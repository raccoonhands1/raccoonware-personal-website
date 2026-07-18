// Fixed-timestep accumulator. Keeps physics deterministic and stable
// regardless of render framerate: we accumulate real elapsed time and run as
// many fixed steps as fit, clamping to avoid a "spiral of death" after a stall.

import { FIXED_DT, MAX_SUBSTEPS } from "../constants";

export class FixedClock {
    private accumulator = 0;
    private last = 0;

    start() {
        this.last = performance.now() / 1000;
        this.accumulator = 0;
    }

    // Given the current time, returns how many fixed steps of FIXED_DT to run.
    tick(nowMs: number): number {
        const now = nowMs / 1000;
        let frame = now - this.last;
        this.last = now;
        // Clamp a huge gap (tab was backgrounded) so we don't run thousands of steps.
        if (frame > 0.25) frame = 0.25;
        this.accumulator += frame;

        let steps = 0;
        while (this.accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
            this.accumulator -= FIXED_DT;
            steps++;
        }
        return steps;
    }
}
