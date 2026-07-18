<template>
    <div v-if="nav.visible" class="nav-layer">
        <!-- On-screen: reticle over the target -->
        <div v-if="nav.onScreen" class="reticle" :style="onScreenStyle">
            <div class="reticle-ring"></div>
            <div class="reticle-label">
                {{ nav.name }}
                <span class="reticle-dist">{{ Math.round(nav.distance) }}u</span>
            </div>
        </div>

        <!-- Off-screen: arrow pinned near the edge, pointing toward the target -->
        <div v-else class="arrow" :style="offScreenStyle">
            <div class="arrow-glyph" :style="{ transform: `rotate(${arrowDeg}deg)` }">➤</div>
            <div class="arrow-label">{{ nav.name }}</div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { gameStore } from "@/game/state/gameStore";

const nav = gameStore.nav;

const onScreenStyle = computed(() => ({
    left: `${nav.x * 100}%`,
    top: `${nav.y * 100}%`,
}));

// Clamp off-screen markers to a margin band so they ride the viewport edge.
const offScreenStyle = computed(() => ({
    left: `${clamp(nav.x, 0.06, 0.94) * 100}%`,
    top: `${clamp(nav.y, 0.1, 0.9) * 100}%`,
}));

// nav.angle uses y-up (NDC); the DOM is y-down, so negate for CSS rotation.
const arrowDeg = computed(() => -(nav.angle * 180) / Math.PI);

function clamp(v: number, lo: number, hi: number) {
    return Math.min(hi, Math.max(lo, v));
}
</script>

<style scoped>
.nav-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 5;
}

.reticle {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
}

.reticle-ring {
    width: 46px;
    height: 46px;
    border: 2px solid rgba(127, 233, 255, 0.85);
    border-radius: 50%;
    box-shadow: 0 0 12px rgba(127, 233, 255, 0.4);
    animation: pulse 1.6s ease-in-out infinite;
}

.reticle-label,
.arrow-label {
    font-family: "Courier New", monospace;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #d7f6ff;
    text-shadow: 0 0 6px rgba(0, 0, 0, 0.9);
}

.reticle-dist {
    color: #7fe9ff;
    margin-left: 6px;
}

.arrow {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
}

.arrow-glyph {
    font-size: 26px;
    color: #7fe9ff;
    text-shadow: 0 0 10px rgba(127, 233, 255, 0.6);
    line-height: 1;
}

@keyframes pulse {
    0%,
    100% {
        transform: scale(1);
        opacity: 0.9;
    }
    50% {
        transform: scale(1.15);
        opacity: 0.5;
    }
}
</style>
