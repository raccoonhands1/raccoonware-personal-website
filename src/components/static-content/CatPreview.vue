<script setup lang="ts">
import { ref } from 'vue'
import PageShell from '../layout/PageShell.vue'
import SiteBar from '../layout/SiteBar.vue'
import RiveCanvas from '../rive/RiveCanvas.vue'

// Close-up viewer for the ticker's walking cat (public/cat-walk.riv).
const backgrounds = [
  { label: 'PINK', value: 'var(--color-red)' },
  { label: 'PAPER', value: '#f4ede2' },
  { label: 'WHITE', value: '#ffffff' },
]
const bg = ref(backgrounds[0].value)
const sizes = [
  { label: 'TICKER SIZE', value: '2.45em' },
  { label: 'LARGE', value: 'min(70vh, 70vw)' },
]
const size = ref(sizes[1].value)
</script>

<template>
  <PageShell>
    <SiteBar />
    <div class="viewer" :style="{ background: bg }">
      <div class="viewer__stage" :style="{ height: size, width: `calc(${size} * 150 / 124)` }">
        <RiveCanvas src="/cat-walk.riv" fit="Contain" alignment="Center" />
      </div>
      <div class="viewer__controls">
        <span>FIG. 02 — WALK CYCLE · cat-walk.riv</span>
        <button v-for="b in backgrounds" :key="b.label" :class="{ on: bg === b.value }" @click="bg = b.value">{{ b.label }}</button>
        <button v-for="s in sizes" :key="s.label" :class="{ on: size === s.value }" @click="size = s.value">{{ s.label }}</button>
      </div>
    </div>
  </PageShell>
</template>

<style scoped>
.viewer {
  min-height: calc(100dvh - var(--frame-gutter) * 2 - 3rem);
  display: grid;
  place-items: center;
  position: relative;
  font-family: var(--font-mono);
}

.viewer__stage {
  position: relative;
}

.viewer__stage :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.viewer__controls {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.7rem 1.2rem;
  border-top: 1px solid var(--color-black);
  font-size: 0.65rem;
  letter-spacing: 0.18em;
  color: var(--color-black);
}

.viewer__controls span {
  margin-right: auto;
}

.viewer__controls button {
  font-size: 0.65rem;
  letter-spacing: 0.18em;
  padding: 0.3rem 0.6rem;
}

.viewer__controls button.on {
  background: var(--color-black);
  color: var(--color-red);
}
</style>
