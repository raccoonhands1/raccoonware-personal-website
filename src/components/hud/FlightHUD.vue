<template>
    <div class="hud">
        <!-- Top-left: mission progress -->
        <div class="panel top-left">
            <div class="title">SYSTEM SURVEY</div>
            <div class="progress">
                {{ store.discoveredIds.length }} / {{ store.totalPlanets }} WORLDS LOGGED
            </div>
            <div class="bar">
                <div class="bar-fill" :style="{ width: progressPct + '%' }"></div>
            </div>
        </div>

        <!-- Top-right: fallback link -->
        <div class="panel top-right">
            <RouterLink class="text-link" to="/resume">resume (text version) ↗</RouterLink>
        </div>

        <!-- Out-of-bounds warning -->
        <div v-if="store.outOfBounds" class="warning">
            ⚠ GRAVITY TETHER ENGAGED — RETURNING TO SYSTEM
        </div>

        <!-- Launch prompt -->
        <div v-if="isLaunch" class="launch">
            <div class="launch-title">LAUNCH SEQUENCE</div>
            <div class="launch-sub">
                hold <kbd>Shift</kbd> to ride the guided ascent into orbit
            </div>
            <div class="bar wide">
                <div class="bar-fill" :style="{ width: store.launchProgress * 100 + '%' }"></div>
            </div>
            <div class="launch-pct">ASCENT {{ Math.round(store.launchProgress * 100) }}%</div>
        </div>

        <!-- Bottom-left: telemetry -->
        <div class="panel bottom-left">
            <div class="readout">
                <span class="k">SPEED</span><span class="v">{{ store.speed.toFixed(1) }} u/s</span>
            </div>
            <div class="readout">
                <span class="k">SUN DIST</span
                ><span class="v">{{ Math.round(store.distanceToSun) }} u</span>
            </div>
            <div class="readout">
                <span class="k">ENGINE</span>
                <span class="v" :class="{ live: store.throttle > 0.02, turbo: store.turbo }">
                    {{ store.turbo ? "⏵⏵ TURBO" : store.throttle > 0.02 ? "▲ THRUST" : "○ COAST" }}
                </span>
            </div>
        </div>

        <!-- Super-boost charge / ready / hyperspace banner -->
        <div v-if="!isLaunch && (store.turbo || store.superBoost)" class="boost">
            <div v-if="store.superBoost" class="boost-active">⏵⏵⏵ HYPERSPACE ⏵⏵⏵</div>
            <template v-else>
                <div class="boost-label">
                    {{ store.turboCharge >= 1 ? "SUPER BOOST READY" : "CHARGING SUPER BOOST" }}
                </div>
                <div class="bar wide">
                    <div class="bar-fill charge" :style="{ width: store.turboCharge * 100 + '%' }"></div>
                </div>
                <div v-if="store.turboCharge >= 1" class="boost-prompt">
                    <template v-if="store.deepSpace">press <kbd>Space</kbd> for hyperspace</template>
                    <template v-else>reach deep space to jump</template>
                </div>
            </template>
        </div>

        <!-- Left: KSP-style throttle / speed meter (flight only) -->
        <div v-if="!isLaunch" class="throttle" :class="{ turbo: store.turbo }">
            <div class="throttle-track">
                <div class="throttle-fill" :style="{ height: store.throttle * 100 + '%' }"></div>
                <div v-if="store.turbo" class="throttle-over"></div>
                <div class="throttle-max-line"></div>
            </div>
            <div class="throttle-label">{{ store.turbo ? "TURBO" : "THR" }}</div>
        </div>

        <!-- Bottom-right: controls -->
        <div class="panel bottom-right">
            <template v-if="isLaunch">
                <div class="ctl"><kbd>Shift</kbd> thrust</div>
                <div class="ctl locked"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> steer · locked</div>
                <div class="ctl locked"><kbd>Q</kbd><kbd>E</kbd> roll · locked</div>
                <div class="hint">controls unlock in orbit</div>
            </template>
            <template v-else-if="isSurface">
                <div class="ctl"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> steer · <kbd>Q</kbd><kbd>E</kbd> roll</div>
                <div class="ctl"><kbd>Shift</kbd> thrust · <kbd>Ctrl</kbd> brake</div>
                <div class="ctl"><kbd>L</kbd> take off</div>
                <div class="hint">altitude {{ Math.round(store.distanceToSun) }} u</div>
            </template>
            <template v-else>
                <div class="ctl"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> steer · <kbd>Q</kbd><kbd>E</kbd> roll</div>
                <div class="ctl"><kbd>Shift</kbd> accelerate / hold for turbo</div>
                <div class="ctl"><kbd>Ctrl</kbd> brake · <kbd>Space</kbd> hyperspace</div>
                <div v-if="store.orbitingPlanetId" class="ctl land"><kbd>L</kbd> land on this world</div>
                <div class="hint">fly into a world to log it</div>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { gameStore } from "@/game/state/gameStore";

const store = gameStore;
const isLaunch = computed(() => store.phase === "launch");
const isSurface = computed(() => store.phase === "surface");
const progressPct = computed(() =>
    store.totalPlanets ? (store.discoveredIds.length / store.totalPlanets) * 100 : 0
);
</script>

<style scoped>
.hud {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 4;
    font-family: "Courier New", monospace;
    color: #d7f6ff;
}

.panel {
    position: absolute;
    background: rgba(8, 16, 28, 0.66);
    border: 1px solid rgba(127, 233, 255, 0.3);
    border-radius: 4px;
    padding: 10px 14px;
    backdrop-filter: blur(3px);
    letter-spacing: 0.08em;
}

.top-left {
    top: 18px;
    left: 18px;
}
.top-right {
    top: 18px;
    right: 18px;
    pointer-events: auto;
}
.bottom-left {
    bottom: 18px;
    left: 18px;
    min-width: 190px;
}
.bottom-right {
    bottom: 18px;
    right: 18px;
    text-align: right;
}

.title {
    font-size: 11px;
    color: #7fe9ff;
    text-transform: uppercase;
}
.progress {
    font-size: 13px;
    margin-top: 4px;
}
.bar {
    margin-top: 6px;
    height: 4px;
    width: 180px;
    background: rgba(127, 233, 255, 0.15);
    border-radius: 2px;
    overflow: hidden;
}
.bar-fill {
    height: 100%;
    background: #7fe9ff;
    box-shadow: 0 0 8px rgba(127, 233, 255, 0.7);
    transition: width 0.4s ease;
}

.text-link {
    font-size: 12px;
    color: #7fe9ff;
    text-decoration: none;
}
.text-link:hover {
    color: #d7f6ff;
    text-decoration: underline;
}

.warning {
    position: absolute;
    top: 22px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(60, 20, 10, 0.8);
    border: 1px solid rgba(255, 130, 90, 0.7);
    color: #ffb89a;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 12px;
    letter-spacing: 0.12em;
    animation: blink 1.1s step-start infinite;
}

.readout {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    font-size: 13px;
    padding: 2px 0;
}
.readout .k {
    color: #6fb5c8;
}
.readout .v {
    color: #d7f6ff;
}
.readout .v.live {
    color: #8dff9e;
    text-shadow: 0 0 8px rgba(141, 255, 158, 0.6);
}
.readout .v.turbo {
    color: #ffd166;
    text-shadow: 0 0 10px rgba(255, 209, 102, 0.8);
}

/* KSP-style throttle meter, pinned to the left edge */
.throttle {
    position: absolute;
    left: 20px;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}
.throttle-track {
    position: relative;
    width: 16px;
    height: 190px;
    background: rgba(8, 16, 28, 0.66);
    border: 1px solid rgba(127, 233, 255, 0.35);
    border-radius: 3px;
    overflow: hidden;
    display: flex;
    flex-direction: column-reverse;
}
.throttle-fill {
    width: 100%;
    background: linear-gradient(180deg, #7fe9ff, #3aa8c8);
    box-shadow: 0 0 10px rgba(127, 233, 255, 0.6);
    transition: height 0.12s linear;
}
.throttle-over {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(255, 209, 102, 0.85), rgba(255, 140, 60, 0.25));
    mix-blend-mode: screen;
    animation: turbopulse 0.5s ease-in-out infinite;
}
/* "Resting max" tick near the top of the track. */
.throttle-max-line {
    position: absolute;
    top: 6px;
    left: 0;
    right: 0;
    height: 1px;
    background: rgba(255, 255, 255, 0.5);
}
.throttle.turbo .throttle-track {
    border-color: rgba(255, 209, 102, 0.8);
    box-shadow: 0 0 14px rgba(255, 209, 102, 0.5);
}
.throttle-label {
    font-family: "Courier New", monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: #7fe9ff;
}
.throttle.turbo .throttle-label {
    color: #ffd166;
}

@keyframes turbopulse {
    0%,
    100% {
        opacity: 0.55;
    }
    50% {
        opacity: 1;
    }
}

.ctl {
    font-size: 12px;
    color: #9fc4d2;
    padding: 2px 0;
}
.ctl.locked {
    color: #5b7482;
    opacity: 0.7;
}
.ctl.dim {
    color: #6fb5c8;
    font-style: italic;
}
.ctl.land {
    color: #8dff9e;
    text-shadow: 0 0 8px rgba(141, 255, 158, 0.5);
}

.launch {
    position: absolute;
    bottom: 12%;
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
    width: min(460px, 80vw);
}
.launch-title {
    font-size: 15px;
    letter-spacing: 0.3em;
    color: #7fe9ff;
    text-shadow: 0 0 10px rgba(127, 233, 255, 0.5);
}
.launch-sub {
    margin-top: 8px;
    font-size: 13px;
    color: #cfe6f2;
}
.launch-pct {
    margin-top: 8px;
    font-size: 12px;
    letter-spacing: 0.16em;
    color: #7fe9ff;
}
.bar.wide {
    width: 100%;
    height: 6px;
    margin: 12px auto 0;
}
.bar-fill.charge {
    background: #ffd166;
    box-shadow: 0 0 8px rgba(255, 209, 102, 0.7);
}

.boost {
    position: absolute;
    bottom: 15%;
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
    width: min(420px, 74vw);
}
.boost-label {
    font-size: 12px;
    letter-spacing: 0.2em;
    color: #ffd166;
}
.boost-prompt {
    margin-top: 8px;
    font-size: 13px;
    color: #d7f6ff;
    animation: blink 1.1s step-start infinite;
}
.boost-active {
    font-size: 18px;
    letter-spacing: 0.3em;
    color: #cfe4ff;
    text-shadow: 0 0 16px rgba(160, 210, 255, 0.9);
    animation: blink 0.5s step-start infinite;
}
kbd {
    display: inline-block;
    min-width: 14px;
    padding: 1px 5px;
    margin: 0 1px;
    background: rgba(127, 233, 255, 0.12);
    border: 1px solid rgba(127, 233, 255, 0.4);
    border-radius: 3px;
    color: #d7f6ff;
    font-size: 11px;
}
.hint {
    margin-top: 6px;
    font-size: 11px;
    color: #6fb5c8;
    font-style: italic;
}

@keyframes blink {
    50% {
        opacity: 0.55;
    }
}
</style>
