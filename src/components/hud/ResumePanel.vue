<template>
    <Transition name="slide">
        <aside v-if="payload" class="resume-panel">
            <div class="kicker">{{ payload.kicker }}</div>
            <h2 class="heading">{{ payload.heading }}</h2>
            <div class="rule"></div>

            <section v-for="(sec, i) in payload.sections" :key="i" class="section">
                <div v-if="sec.label" class="section-label">{{ sec.label }}</div>

                <ul v-if="sec.style === 'bullets'" class="bullets">
                    <li v-for="(item, j) in sec.items" :key="j">{{ item }}</li>
                </ul>

                <div v-else-if="sec.style === 'chips'" class="chips">
                    <span v-for="(item, j) in sec.items" :key="j" class="chip">{{ item }}</span>
                </div>

                <p v-else v-for="(item, j) in sec.items" :key="j" class="para">{{ item }}</p>
            </section>

            <a v-if="payload.link" class="link" :href="payload.link.url" target="_blank" rel="noopener">
                {{ payload.link.label }} ↗
            </a>

            <div class="footer">ORBIT ESTABLISHED · leave the SOI to close</div>
        </aside>
    </Transition>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { gameStore } from "@/game/state/gameStore";
import { planets, star, type Payload } from "@/data/solarSystem";

const payloadById = new Map<string, Payload>();
payloadById.set(star.id, star.payload);
for (const p of planets) payloadById.set(p.id, p.payload);

const payload = computed<Payload | null>(() =>
    gameStore.orbitingPlanetId ? payloadById.get(gameStore.orbitingPlanetId) ?? null : null
);
</script>

<style scoped>
.resume-panel {
    position: absolute;
    top: 0;
    right: 0;
    z-index: 6;
    width: min(420px, 92vw);
    max-height: 100vh;
    overflow-y: auto;
    padding: 28px 26px 34px;
    box-sizing: border-box;
    background: linear-gradient(180deg, rgba(8, 16, 30, 0.94), rgba(6, 12, 22, 0.9));
    border-left: 1px solid rgba(127, 233, 255, 0.4);
    box-shadow: -18px 0 50px rgba(0, 0, 0, 0.55);
    color: #e6f6ff;
    font-family: Inter, system-ui, sans-serif;
    pointer-events: auto;
}

.kicker {
    font-family: "Courier New", monospace;
    font-size: 11px;
    letter-spacing: 0.22em;
    color: #7fe9ff;
    text-transform: uppercase;
}
.heading {
    margin: 6px 0 0;
    font-size: 30px;
    line-height: 1.1;
    color: #ffffff;
}
.rule {
    height: 1px;
    margin: 16px 0;
    background: linear-gradient(90deg, rgba(127, 233, 255, 0.7), transparent);
}

.section {
    margin-bottom: 18px;
}
.section-label {
    font-family: "Courier New", monospace;
    font-size: 11px;
    letter-spacing: 0.16em;
    color: #6fb5c8;
    margin-bottom: 8px;
}

.bullets {
    margin: 0;
    padding-left: 18px;
}
.bullets li {
    margin: 5px 0;
    font-size: 14px;
    line-height: 1.5;
    color: #cfe6f2;
}

.para {
    margin: 0 0 10px;
    font-size: 14px;
    line-height: 1.6;
    color: #cfe6f2;
}

.chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}
.chip {
    font-size: 12px;
    padding: 5px 10px;
    background: rgba(127, 233, 255, 0.1);
    border: 1px solid rgba(127, 233, 255, 0.35);
    border-radius: 999px;
    color: #d7f6ff;
}

.link {
    display: inline-block;
    margin-top: 4px;
    font-size: 13px;
    color: #7fe9ff;
    text-decoration: none;
}
.link:hover {
    text-decoration: underline;
}

.footer {
    margin-top: 22px;
    font-family: "Courier New", monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: #4f7c8c;
    text-transform: uppercase;
}

.slide-enter-active,
.slide-leave-active {
    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
}
.slide-enter-from,
.slide-leave-to {
    transform: translateX(100%);
    opacity: 0;
}
</style>
