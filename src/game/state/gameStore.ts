// The bridge between the Three.js cinematic and the Vue UI. The scroll director
// writes here every frame; HUD components read reactively.

import { reactive } from "vue";

export interface GameState {
    // Which body's résumé panel is currently revealed (planet id, or the star's
    // id for the contact/closing panel). null = no panel.
    revealId: string | null;
    progress: number; // scroll progress through the journey, 0..1
    started: boolean; // has the viewer scrolled at all (hides the intro hint)
}

export const gameStore = reactive<GameState>({
    revealId: null,
    progress: 0,
    started: false,
});

export function resetGameStore() {
    gameStore.revealId = null;
    gameStore.progress = 0;
    gameStore.started = false;
}
