<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import PageShell from '../layout/PageShell.vue'
import Footer from './Footer.vue'
import Hero from './Hero.vue'
import Work from './Work.vue'

// The hero is red; everything below it is the dark page. Between them runs
// a lightning-shaped boundary that sweeps up the screen as you scroll out of
// the hero: above it you see the hero (clipped to the red side), below it
// the dark page (clipped to the black side, with a black backdrop filling
// it). Each side masks its own content, so hero text only ever shows on red
// and the dark page's text only on black. Position is 1:1 with scroll.

/**
 * The bolt edge, left to right: x as a fraction of the width, y as an
 * offset from the boundary's centre line in viewport heights. Going back on
 * x (the notches) is what makes it read as a bolt rather than a zigzag.
 */
const EDGE: [number, number][] = [
  [-0.02, -0.22], [0.42, -0.04], [0.35, 0.03], [0.7, 0.19], [0.63, 0.25], [1.02, 0.42],
]
const TOP = Math.min(...EDGE.map(([, y]) => y))
const BOTTOM = Math.max(...EDGE.map(([, y]) => y))
/** Scroll (in viewport heights) where the sweep starts, and how long it takes. */
const START = 0.12
const SPAN = 0.9

const heroWrap = ref<HTMLElement | null>(null)
const dark = ref<HTMLElement | null>(null)
const backdrop = ref<HTMLElement | null>(null)

let queued = false

function update() {
  queued = false
  const vw = window.innerWidth
  const vh = window.innerHeight
  const p = Math.min(Math.max((window.scrollY / vh - START) / SPAN, 0), 1)
  // The centre line travels from just below the screen to just above it.
  const from = vh * (1 - TOP) + 4
  const to = -vh * BOTTOM - 4
  const cy = from + (to - from) * p
  const edge = EDGE.map(([fx, fy]) => [fx * vw, cy + fy * vh] as const)

  // Polygons in each element's own box: shift by its viewport offset.
  const below = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const pts = edge.map(([x, y]) => `${x - r.left}px ${y - r.top}px`)
    return `polygon(${pts.join(', ')}, ${vw - r.left + 50}px ${r.height + 50}px, ${-r.left - 50}px ${r.height + 50}px)`
  }
  const above = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const pts = edge.map(([x, y]) => `${x - r.left}px ${y - r.top}px`)
    return `polygon(${-r.left - 50}px ${-50}px, ${vw - r.left + 50}px ${-50}px, ${[...pts].reverse().join(', ')})`
  }

  if (heroWrap.value) heroWrap.value.style.clipPath = p >= 1 ? 'inset(0 0 100% 0)' : p <= 0 ? '' : above(heroWrap.value)
  if (dark.value) dark.value.style.clipPath = p >= 1 ? '' : below(dark.value)
  if (backdrop.value) {
    backdrop.value.style.clipPath = p <= 0 ? 'inset(100% 0 0 0)' : p >= 1 ? '' : below(backdrop.value)
  }
}

function onScroll() {
  if (queued) return
  queued = true
  requestAnimationFrame(update)
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  update()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <PageShell>
    <!-- Black behind everything, shown on the dark side of the boundary. -->
    <div ref="backdrop" class="landing__backdrop" aria-hidden="true" />
    <div ref="heroWrap" class="landing__layer">
      <Hero />
    </div>
    <div ref="dark" class="landing__layer dark-zone">
      <Work />
      <Footer />
    </div>
  </PageShell>
</template>

<style scoped>
.landing__backdrop {
  position: fixed;
  inset: 0;
  background: var(--color-black);
  clip-path: inset(100% 0 0 0);
  pointer-events: none;
}

.landing__layer {
  position: relative;
}
</style>
