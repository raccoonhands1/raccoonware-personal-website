<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import PageShell from '../layout/PageShell.vue'
import Footer from './Footer.vue'
import Hero from './Hero.vue'
import Work from './Work.vue'

// The hero is red; everything below it is the dark page. The transition
// between them is a yarn ball: as you scroll out of the hero it rolls in from
// the bottom left and up across the screen on a wavy path, unspooling its
// string behind it. Everything below the laid string is the dark page (the
// dark content clipped to it, a black backdrop filling in behind the hero);
// the hero shows above the string and ahead of the ball. Once the ball has
// left, the string lifts off the top. All 1:1 with scroll.

/** Scroll (in viewport heights) where the yarn starts, and how long it runs. */
const START = 0.1
const SPAN = 1.0
/** Share of the run spent rolling; the rest lifts the string away. */
const ROLL = 0.68
const BALL_R = 46

const heroWrap = ref<HTMLElement | null>(null)
const dark = ref<HTMLElement | null>(null)
const backdrop = ref<HTMLElement | null>(null)

const yarn = ref({ show: false, ball: false, d: '', bx: 0, by: 0, angle: 0 })

let queued = false

/** The ball's path across the viewport, t in 0..1. */
function along(t: number, vw: number, vh: number): [number, number] {
  return [
    vw * (-0.08 + 1.16 * t),
    vh * (1.06 - 0.88 * t + 0.08 * Math.sin(2.6 * Math.PI * t)),
  ]
}

function update() {
  queued = false
  const vw = window.innerWidth
  const vh = window.innerHeight
  const p = Math.min(Math.max((window.scrollY / vh - START) / SPAN, 0), 1)
  const roll = Math.min(p / ROLL, 1)
  const lift = Math.max((p - ROLL) / (1 - ROLL), 0) * vh * 1.25

  // the laid string: the path from the start up to the ball
  const N = 72
  const pts: [number, number][] = []
  for (let i = 0; i <= N; i++) {
    const [x, y] = along((roll * i) / N, vw, vh)
    pts.push([x, y - lift])
  }
  const [bx, by] = pts[pts.length - 1]

  // dark side: under the string, left of the ball
  const below = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const P = pts.map(([x, y]) => `${x - r.left}px ${y - r.top}px`)
    const floor = Math.max(vh, r.bottom) + 60 - r.top
    return `polygon(${P.join(', ')}, ${bx - r.left}px ${floor}px, ${pts[0][0] - r.left}px ${floor}px)`
  }
  // hero side: everything else
  const above = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const P = [...pts].reverse().map(([x, y]) => `${x - r.left}px ${y - r.top}px`)
    const floor = Math.max(vh, r.bottom) + 60 - r.top
    return `polygon(${-r.left - 60}px ${-r.top - 60}px, ${vw - r.left + 60}px ${-r.top - 60}px, ` +
      `${vw - r.left + 60}px ${floor}px, ${bx - r.left}px ${floor}px, ${P.join(', ')})`
  }

  if (heroWrap.value) heroWrap.value.style.clipPath = p >= 1 ? 'inset(0 0 100% 0)' : p <= 0 ? '' : above(heroWrap.value)
  if (dark.value) dark.value.style.clipPath = p >= 1 ? '' : p <= 0 ? 'inset(0 0 100% 0)' : below(dark.value)
  if (backdrop.value) backdrop.value.style.clipPath = p <= 0 ? 'inset(100% 0 0 0)' : p >= 1 ? '' : below(backdrop.value)

  // string length so far -> how far the ball has turned
  let len = 0
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  yarn.value = {
    show: p > 0 && p < 1,
    ball: p > 0 && roll < 1,
    d: 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L'),
    bx, by,
    angle: (len / BALL_R) * (180 / Math.PI),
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
    <!-- The yarn ball and its string, above everything; never takes clicks. -->
    <svg v-show="yarn.show" class="yarn" aria-hidden="true">
      <path class="yarn__string" :d="yarn.d" />
      <path class="yarn__twist" :d="yarn.d" />
      <g v-if="yarn.ball" :transform="`translate(${yarn.bx} ${yarn.by}) rotate(${yarn.angle})`">
        <circle class="yarn__ball" :r="BALL_R" />
        <path class="yarn__wind" d="M-40,-18 C-20,-44 22,-44 42,-14" />
        <path class="yarn__wind" d="M-45,4 C-20,-26 24,-30 46,6" />
        <path class="yarn__wind" d="M-38,26 C-14,-2 26,-6 40,24" />
        <path class="yarn__wind" d="M-18,-42 C-36,-10 -30,22 -6,45" />
        <path class="yarn__wind" d="M14,-44 C34,-14 30,20 10,45" />
      </g>
    </svg>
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

.yarn {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  z-index: 40;
  pointer-events: none;
  overflow: visible;
}

.yarn__string,
.yarn__twist {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.yarn__string {
  stroke: var(--color-white);
  stroke-width: 7;
}

/* a short dash run along the string reads as twisted fibre */
.yarn__twist {
  stroke: var(--color-black);
  stroke-width: 2;
  stroke-dasharray: 5 7;
  opacity: 0.55;
}

.yarn__ball {
  fill: var(--color-white);
  stroke: var(--color-black);
  stroke-width: 3;
}

.yarn__wind {
  fill: none;
  stroke: var(--color-black);
  stroke-width: 2.2;
  stroke-linecap: round;
  opacity: 0.8;
}
</style>
