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
                <span class="v" :class="{ live: store.throttle }">
                    {{ store.throttle ? "▲ THRUST" : "○ COAST" }}
                </span>
            </div>
        </div>

        <!-- Bottom-right: controls -->
        <div class="panel bottom-right">
            <template v-if="isLaunch">
                <div class="ctl"><kbd>Shift</kbd> thrust</div>
                <div class="ctl locked"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> steer · locked</div>
                <div class="ctl locked"><kbd>Q</kbd><kbd>E</kbd> roll · locked</div>
                <div class="hint">controls unlock in orbit</div>
            </template>
            <template v-else>
                <div class="ctl"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> steer · <kbd>Q</kbd><kbd>E</kbd> roll</div>
                <div class="ctl"><kbd>Shift</kbd> accelerate · <kbd>Ctrl</kbd> brake</div>
                <div class="ctl dim">point where you want to go</div>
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
