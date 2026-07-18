<template>
    <div class="space-root">
        <canvas ref="canvasEl" class="space-canvas"></canvas>
        <FlightHUD />
        <NavMarker />
        <ResumePanel />
    </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from "vue";
import { Engine } from "@/game/engine/Engine";
import FlightHUD from "@/components/hud/FlightHUD.vue";
import NavMarker from "@/components/hud/NavMarker.vue";
import ResumePanel from "@/components/hud/ResumePanel.vue";

const canvasEl = ref<HTMLCanvasElement | null>(null);
let engine: Engine | null = null;

onMounted(() => {
    if (!canvasEl.value) return;
    engine = new Engine(canvasEl.value);
    engine.start();
});

onBeforeUnmount(() => {
    engine?.dispose();
    engine = null;
});
</script>

<style scoped>
/* Fixed to the viewport so the global #app / body flex layout can't shrink it. */
.space-root {
    position: fixed;
    inset: 0;
    overflow: hidden;
    background: #05060c;
}
.space-canvas {
    display: block;
    width: 100%;
    height: 100%;
}
</style>
