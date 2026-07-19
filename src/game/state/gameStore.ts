// The one and only bridge between the Three.js engine and the Vue HUD.
// The engine writes telemetry + events here every frame; HUD components read
// from it reactively. Nothing else couples the two worlds.

import { reactive } from "vue";

export type GamePhase = "flight" | "surface";

export interface GameState {
    // Flow
    phase: GamePhase; // "flight" = free-flight (start in orbit); "surface" = landed world

    // Live telemetry (HUD readouts)
    speed: number; // ship speed, u/s
    throttle: number; // 0..1 throttle setting (drives the KSP-style meter)
    turbo: boolean; // is turbo (overdrive) engaged?
    turboCharge: number; // 0..1 progress toward super-boost readiness
    superBoost: boolean; // is the hyperspace super boost engaged?
    gravityAssist: boolean; // slingshotting past a planet (unbound flyby in a SOI)
    deepSpace: boolean; // clear of every planet's SOI (super boost allowed)
    distanceToSun: number; // ship distance from the sun
    outOfBounds: boolean; // is the boundary spring currently pulling us back?

    // Objectives / discovery
    orbitingPlanetId: string | null; // planet whose SOI we're bound within (drives ResumePanel)
    nextTargetId: string | null; // next unexplored planet (drives NavMarker)
    discoveredIds: string[]; // planets already orbited
    totalPlanets: number;

    // Nav marker: screen-space position + off-screen state of the next target.
    // Updated by CameraRig each frame after projection.
    nav: {
        visible: boolean;
        onScreen: boolean;
        x: number; // 0..1 (fraction of viewport width)
        y: number; // 0..1 (fraction of viewport height)
        angle: number; // radians, direction to point an off-screen arrow
        distance: number; // world distance to the target
        name: string;
    };
}

export const gameStore = reactive<GameState>({
    phase: "flight",
    speed: 0,
    throttle: 0,
    turbo: false,
    turboCharge: 0,
    superBoost: false,
    gravityAssist: false,
    deepSpace: true,
    distanceToSun: 0,
    outOfBounds: false,
    orbitingPlanetId: null,
    nextTargetId: null,
    discoveredIds: [],
    totalPlanets: 0,
    nav: {
        visible: false,
        onScreen: false,
        x: 0.5,
        y: 0.5,
        angle: 0,
        distance: 0,
        name: "",
    },
});

export function resetGameStore() {
    gameStore.phase = "flight";
    gameStore.speed = 0;
    gameStore.throttle = 0;
    gameStore.turbo = false;
    gameStore.turboCharge = 0;
    gameStore.superBoost = false;
    gameStore.gravityAssist = false;
    gameStore.deepSpace = true;
    gameStore.distanceToSun = 0;
    gameStore.outOfBounds = false;
    gameStore.orbitingPlanetId = null;
    gameStore.nextTargetId = null;
    gameStore.discoveredIds = [];
    gameStore.totalPlanets = 0;
    gameStore.nav.visible = false;
}
