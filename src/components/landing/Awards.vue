<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { resume } from '../../data/resume'

// Awards, one row each. As a row scrolls up the screen its own yarn ball
// rolls across, unspooling an uneven yarn trail that becomes the row's
// dividing line, and the award reveals behind the ball. Rows alternate:
// left to right, then right to left, and so on. Scroll-linked, so the balls
// roll back if you scroll up.

const awards = resume.achievements
const BALL_R = 22
const H = 60            // trail lane height (svg units = px)

const rows = ref<HTMLElement[]>([])
const progress = ref<number[]>(awards.map(() => 0))
const width = ref(1000)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Deterministic, smooth unevenness for row i at x (0..1). */
function wobble(i: number, u: number) {
  const a = 1 + i * 1.7
  return (
    7 * Math.sin(2 * Math.PI * (1.3 * u + 0.17 * a)) +
    4 * Math.sin(2 * Math.PI * (3.1 * u + 0.41 * a)) +
    2 * Math.sin(2 * Math.PI * (7.7 * u + 0.73 * a))
  )
}

/** Trail from the start side to the ball, plus the ball's position. */
function lane(i: number) {
  const p = progress.value[i] ?? 0
  const w = width.value
  const ltr = i % 2 === 0
  const margin = BALL_R + 6
  const N = 80
  const pts: [number, number][] = []
  for (let k = 0; k <= N; k++) {
    const t = (p * k) / N                         // fraction of the run laid so far
    const u = ltr ? t : 1 - t                     // position across the row
    pts.push([margin + u * (w - 2 * margin), H / 2 + wobble(i, u)])
  }
  const [bx, by] = pts[pts.length - 1]
  let len = 0
  for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])
  return {
    d: 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L'),
    bx,
    by: by - BALL_R + 3,                          // the ball sits on its trail
    // rolling: turns by the distance travelled, direction follows travel
    angle: ((ltr ? 1 : -1) * len / BALL_R) * (180 / Math.PI),
    p,
    ltr,
  }
}

let queued = false
function update() {
  queued = false
  const vh = window.innerHeight
  const lane0 = rows.value[0]?.querySelector('svg')
  if (lane0) width.value = lane0.clientWidth
  progress.value = rows.value.map((el) => {
    if (reduced) return 1
    const r = el.getBoundingClientRect()
    // rolls as the row travels from 85% to 62% of the way down the screen,
    // a short window, so the balls go roughly one at a time
    return Math.min(Math.max((vh * 0.85 - r.top) / (vh * 0.23), 0), 1)
  })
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
        :class="{ 'award--rtl': i % 2 === 1 }"
      >
        <p
          class="award__text"
          :style="{
            clipPath: lane(i).ltr
              ? `inset(-10% ${(1 - lane(i).p) * 100}% -10% 0)`
              : `inset(-10% 0 -10% ${(1 - lane(i).p) * 100}%)`,
          }"
        >
          <span class="award__index">{{ String(i + 1).padStart(2, '0') }}</span>
          {{ award }}
        </p>

        <svg class="award__lane" :viewBox="`0 0 ${width} ${H}`" :height="H" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <clipPath :id="`ball-${i}`"><circle :r="BALL_R" /></clipPath>
          </defs>
          <path class="trail" :d="lane(i).d" />
          <g v-if="lane(i).p > 0 && lane(i).p < 1" :transform="`translate(${lane(i).bx} ${lane(i).by}) rotate(${lane(i).angle})`">
            <circle class="ball" :r="BALL_R" />
            <!-- wound strands: solid yarn with dark gaps between, two wraps -->
            <g :clip-path="`url(#ball-${i})`">
              <path v-for="k in 6" :key="`a${k}`" class="strand" :d="`M-30,${-26 + k * 8} Q0,${-34 + k * 8} 30,${-26 + k * 8}`" />
              <path v-for="k in 4" :key="`b${k}`" class="strand strand--cross" :d="`M${-22 + k * 9},-30 Q${-30 + k * 9},0 ${-22 + k * 9},30`" />
            </g>
            <circle class="ball__rim" :r="BALL_R" />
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
  padding: clamp(1rem, 3vh, 2rem) clamp(0.85rem, 2vw, 1.6rem) 0;
}

.award__text {
  margin: 0 0 0.4rem;
  max-width: 60ch;
  font-size: clamp(0.85rem, 1.6vw, 1.35rem);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
}

.award--rtl .award__text {
  margin-left: auto;
  text-align: right;
}

.award__index {
  display: inline-block;
  margin-right: 0.8em;
  font-size: 0.55em;
  font-weight: 400;
  letter-spacing: 0.1em;
  vertical-align: middle;
}

.award--rtl .award__index {
  margin-right: 0;
  margin-left: 0.8em;
  float: right;
  margin-top: 0.55em;
}

.award__lane {
  display: block;
  width: 100%;
  overflow: visible;
}

.trail {
  fill: none;
  stroke: var(--color-red);
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ball {
  fill: var(--page-bg);
}

.strand {
  fill: none;
  stroke: var(--color-red);
  stroke-width: 4.5;
  stroke-linecap: round;
}

.strand--cross {
  stroke-width: 3.5;
}

.ball__rim {
  fill: none;
  stroke: var(--color-red);
  stroke-width: 2.5;
}
</style>
