<template>
    <div class="scroll-hud">
        <!-- Intro title + scroll hint; fades out once the viewer starts scrolling. -->
        <Transition name="fade">
            <div v-if="!store.started" class="intro">
                <div class="name">{{ name }}</div>
                <div class="title">{{ title }}</div>
                <div class="hint">scroll to explore <span class="chev">↓</span></div>
            </div>
        </Transition>

        <!-- Thin progress rail down the right edge. -->
        <div class="rail">
            <div class="rail-fill" :style="{ height: store.progress * 100 + '%' }"></div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { gameStore } from "@/game/state/gameStore";
import { resume } from "@/data/resume";

const store = gameStore;
const name = resume.contact.name;
const title = resume.contact.title;
</script>

<style scoped>
.scroll-hud {
    position: absolute;
    inset: 0;
    pointer-events: none;
    font-family: Inter, system-ui, sans-serif;
    color: #e6f6ff;
}

.intro {
    position: absolute;
    left: 50%;
    top: 62%;
    transform: translate(-50%, -50%);
    text-align: center;
    text-shadow: 0 2px 24px rgba(0, 0, 0, 0.7);
}
.name {
    font-size: clamp(28px, 5vw, 54px);
    font-weight: 700;
    letter-spacing: 0.01em;
    color: #ffffff;
}
.title {
    margin-top: 6px;
    font-size: clamp(13px, 1.6vw, 18px);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #7fe9ff;
}
.hint {
    margin-top: 26px;
    font-family: "Courier New", monospace;
    font-size: 12px;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: #b7d6e6;
}
.chev {
    display: inline-block;
    animation: bob 1.4s ease-in-out infinite;
}
@keyframes bob {
    0%,
    100% {
        transform: translateY(0);
    }
    50% {
        transform: translateY(5px);
    }
}

.rail {
    position: absolute;
    right: 16px;
    top: 18%;
    height: 64%;
    width: 2px;
    background: rgba(127, 233, 255, 0.16);
    border-radius: 2px;
    overflow: hidden;
}
.rail-fill {
    width: 100%;
    background: linear-gradient(180deg, #7fe9ff, #4f7c8c);
    box-shadow: 0 0 10px rgba(127, 233, 255, 0.7);
}

.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.6s ease;
}
.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>
