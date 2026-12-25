<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { resume } from '../../data/resume'

// Awards, one row each (however many there are), each with its own yarn
// ball. When a row first comes into view its ball plays a one-off entry: it
// rolls across, covering the award, unspooling an uneven yarn trail that
// becomes the row's dividing line, and leaves the award behind it. Rows
// alternate: right to left first, then left to right, and so on. Each row
// plays independently as it appears. The last row's ball eases out, stops
// partway across and stays there.

const awards = resume.achievements
const ROW_H = 176                // each award row; the ball spans it

const rows = ref<HTMLElement[]>([])
const progress = ref<number[]>(awards.map(() => 0))
const width = ref(1000)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const R = ROW_H / 2 - 6          // ball radius: covers the row's text
const TRAIL_Y = ROW_H - 7        // the trail runs along the bottom of the row

/** Deterministic, smooth unevenness for row i at x (0..1). */
function wobble(i: number, u: number) {
  const a = 1 + i * 1.7
  return (
    2.6 * Math.sin(2 * Math.PI * (1.3 * u + 0.17 * a)) +
    1.6 * Math.sin(2 * Math.PI * (3.1 * u + 0.41 * a)) +
    0.9 * Math.sin(2 * Math.PI * (7.7 * u + 0.73 * a))
  )
}

const LAST_STOP = 0.7        // the ball comes to rest this far across the last row
const ltrOf = (i: number) => i % 2 === 1                     // first row: right to left
const isLast = (i: number) => i === awards.length - 1
/** How far the ball's centre travels across row i. */
function run(i: number) {
  const w = width.value
  return isLast(i) ? R + LAST_STOP * w : w + 2 * R
}

/** The trail laid so far, and the ball, for row i. The ball enters past one
 *  edge and rolls off the other (on the last row it stops partway); the trail
 *  runs from the start edge to the ball. */
function lane(i: number) {
  const p = progress.value[i] ?? 0
  const w = width.value
  const ltr = ltrOf(i)
  const cx = -R + p * run(i)                     // ball centre from the start edge
  const bx = ltr ? cx : w - cx
  const N = 90
  const pts: string[] = []
  const from = ltr ? 0 : w
  const to = Math.min(Math.max(bx, 0), w)
  for (let k = 0; k <= N; k++) {
    const x = from + ((to - from) * k) / N
    pts.push(`${x.toFixed(1)},${(TRAIL_Y + wobble(i, x / w)).toFixed(1)}`)
  }
  // each ball turns by the distance it has rolled, in its direction of travel
  const rolled = (ltr ? 1 : -1) * p * run(i)
  const resting = isLast(i) && p >= 1
  return {
    d: p > 0 ? 'M' + pts.join(' L') : '',
    bx,
    by: TRAIL_Y - R + 6,
    angle: (rolled / R) * (180 / Math.PI),
    // the award shows only behind the ball
    clip: resting ? 'none' : ltr ? `inset(0 ${Math.max(0, w - bx)}px 0 0)` : `inset(0 0 0 ${Math.max(0, bx)}px)`,
    p,
    ball: p > 0 && (p < 1 || isLast(i)),
  }
}

const DURATION = 850        // ms for a full-width row
const starts: (number | null)[] = awards.map(() => null)
const LAST_DURATION = 2400   // the last row is a slow glide to rest
const durationOf = (i: number) => isLast(i) ? LAST_DURATION : DURATION * (run(i) / (width.value + 2 * R))
let raf = 0
let observer: IntersectionObserver | null = null

// constant speed row to row, so the ball keeps its momentum; only the last
// row eases out as it comes to rest
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

function tick(now: number) {
  let running = false
  progress.value = progress.value.map((_, i) => {
    const t0 = starts[i]
    if (t0 === null) return 0
    const t = Math.min(Math.max((now - t0) / durationOf(i), 0), 1)
    if (t < 1) running = true
    return isLast(i) ? easeOut(t) : t
  })
  raf = running ? requestAnimationFrame(tick) : 0
}

function begin(i: number) {
  if (starts[i] !== null) return
  starts[i] = performance.now()
  if (!raf) raf = requestAnimationFrame(tick)
}

function measure() {
  if (rows.value[0]) width.value = rows.value[0].clientWidth
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  if (reduced) {
    progress.value = awards.map(() => 1)
    return
  }
  observer = new IntersectionObserver((entries) => {
    // in document order, so simultaneous entries queue top to bottom
    entries
      .filter((e) => e.isIntersecting)
      .map((e) => rows.value.indexOf(e.target as HTMLElement))
      .sort((a, b) => a - b)
      .forEach((i) => {
        begin(i)
        observer?.unobserve(rows.value[i])
      })
  }, { rootMargin: '0px 0px -20% 0px' })
  rows.value.forEach((el) => observer?.observe(el))
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
  observer?.disconnect()
  cancelAnimationFrame(raf)
})
</script>

<template>
  <section class="awards">
    <header class="awards__head">
      <h2>AWARDS</h2>
      <span class="awards__count">{{ awards.length }} ON RECORD</span>
    </header>

    <ol class="awards__list">
      <li
        v-for="(award, i) in awards"
        :key="award"
        ref="rows"
        class="award"
        :class="{ 'award--rtl': !ltrOf(i) }"
        :style="{ height: `${ROW_H}px` }"
      >
        <div class="award__content" :style="{ clipPath: lane(i).clip }">
          <span class="award__index">{{ String(i + 1).padStart(2, '0') }}</span>
          <p class="award__text">{{ award }}</p>
        </div>

        <svg class="award__lane" :viewBox="`0 0 ${width} ${ROW_H}`" aria-hidden="true">
          <path class="trail" :d="lane(i).d" />
          <g
            v-if="lane(i).ball"
            :transform="`translate(${lane(i).bx} ${lane(i).by}) rotate(${lane(i).angle}) scale(${R / 100})`"
          >
            <defs>
              <clipPath :id="`ball-${i}`"><circle r="100" /></clipPath>
              <!-- either side of the main sweep -->
              <clipPath :id="`ballL-${i}`"><path d="M40,-112 C10,-20 -40,40 -150,132 L-220,220 L-220,-220 L40,-220 Z" /></clipPath>
              <clipPath :id="`ballR-${i}`"><path d="M136,-112 C106,-20 56,40 -54,148 L-54,220 L220,220 L220,-112 Z" /></clipPath>
            </defs>
            <!-- the ball is solid yarn; the gaps are drawn in the dark colour:
                 thin lines between the bands of two fans either side of a
                 sweep of long curves (each curve over a wider dark copy) -->
            <g :clip-path="`url(#ball-${i})`" class="yarn">
              <circle r="100" class="yarn__base" />
              <g :clip-path="`url(#ballL-${i})`">
                <path v-for="k in 11" :key="`l${k}`" class="yarn__line" :d="`M-150,${-202 + k * 32} L80,${-72 + k * 32}`" />
              </g>
              <g :clip-path="`url(#ballR-${i})`">
                <path v-for="k in 11" :key="`r${k}`" class="yarn__line" :d="`M150,${-195 + k * 31} L-60,${-81 + k * 31}`" />
              </g>
              <template v-for="k in 5" :key="`m${k}`">
                <path class="yarn__gap" :d="`M${16 + k * 24},${-112} C${-14 + k * 24},${-20} ${-64 + k * 24},${40} ${-174 + k * 24},${128 + k * 4}`" />
                <path :d="`M${16 + k * 24},${-112} C${-14 + k * 24},${-20} ${-64 + k * 24},${40} ${-174 + k * 24},${128 + k * 4}`" />
              </template>
            </g>
          </g>
        </svg>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.awards {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
}

.awards__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(0.9rem, 2.5vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
}

.awards__head h2 {
  margin: 0;
  font-size: clamp(1.1rem, 3.4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--page-ink-strong);
}

.awards__count {
  font-size: clamp(0.5rem, 0.72vw, 0.7rem);
  letter-spacing: 0.2em;
}

.awards__list {
  list-style: none;
  margin: 0;
  padding: 0 0 clamp(1rem, 4vh, 3rem);
}

.award {
  position: relative;
  /* no overflow clip: the ball sits down into its trail and overhangs */
}

.award__content {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 1.2rem;
  padding: 0 clamp(0.85rem, 2vw, 1.6rem) 10px;
  box-sizing: border-box;
}

.award--rtl .award__content {
  flex-direction: row-reverse;
  text-align: right;
}

.award__text {
  margin: 0;
  max-width: 52ch;
  font-size: clamp(0.85rem, 1.6vw, 1.35rem);
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.award__index {
  flex: none;
  font-size: clamp(0.5rem, 0.72vw, 0.7rem);
  letter-spacing: 0.1em;
}

.award__lane {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.trail {
  fill: none;
  stroke: var(--color-red);
  stroke-width: 7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.yarn path {
  fill: none;
  stroke: var(--color-red);
  stroke-width: 21;
  stroke-linecap: round;
}

/* a wider dark copy under each band, so crossings and edges show a gap */
.yarn path.yarn__gap {
  stroke: var(--page-bg);
  stroke-width: 29;
}

.yarn__base {
  fill: var(--color-red);
}

/* the dark gap between neighbouring bands in a fan */
.yarn path.yarn__line {
  stroke: var(--page-bg);
  stroke-width: 8;
  stroke-linecap: butt;
}
</style>
