<template>
    <div class="scroll-root">
        <canvas ref="canvasEl" class="space-canvas"></canvas>

        <!-- Fixed viewport overlay for the UI (canvas is fixed behind it). -->
        <div class="ui">
            <ScrollHUD />
            <ResumePanel />
        </div>

        <!-- Tall invisible track: gives the page its scrollable height, which
             drives the cinematic progress. -->
        <div class="scroll-track" aria-hidden="true"></div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from "vue";
import { Cinematic } from "@/game/engine/Cinematic";
import ScrollHUD from "@/components/hud/ScrollHUD.vue";
import ResumePanel from "@/components/hud/ResumePanel.vue";

const canvasEl = ref<HTMLCanvasElement | null>(null);
let cinematic: Cinematic | null = null;
let prevBodyDisplay = "";

function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    cinematic?.setProgress(max > 0 ? window.scrollY / max : 0);
}

onMounted(() => {
    if (!canvasEl.value) return;
    // The global body is flex-centered; switch it to normal flow so the tall
    // scroll track actually produces top-anchored page scrolling.
    prevBodyDisplay = document.body.style.display;
    document.body.style.display = "block";
    window.scrollTo(0, 0);

    cinematic = new Cinematic(canvasEl.value);
    cinematic.start();
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
});

onBeforeUnmount(() => {
    window.removeEventListener("scroll", onScroll);
    cinematic?.dispose();
    cinematic = null;
    document.body.style.display = prevBodyDisplay;
});
</script>

<style scoped>
.scroll-root {
    position: relative;
    width: 100%;
}
.space-canvas {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    display: block;
    z-index: 0;
    background: #05060c;
}
.ui {
    position: fixed;
    inset: 0;
    z-index: 5;
    pointer-events: none;
}
.scroll-track {
    /* ~7 screens of scrolling for the whole journey. */
    height: 700vh;
    pointer-events: none;
}
</style>
