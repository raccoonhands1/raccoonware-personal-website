<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { resume } from '../../data/resume'

// Awards as winged plaques, two per line (a lone last one centred), however
// many there are. Each line has its own yarn ball. When a line first comes
// into view its ball plays a one-off entry: it rolls across, covering the
// plaques, unspooling an uneven yarn trail that becomes the line's divider,
// and leaves the plaques behind it. Lines alternate: right to left first,
// then left to right. The last line's ball eases out slowly and comes to rest
// just past that line's plaques, and stays there.

const awards = resume.achievements
/** Two plaques per line. */
const lines: { text: string; n: number }[][] = []
awards.forEach((text, n) => {
  if (n % 2 === 0) lines.push([])
  lines[lines.length - 1].push({ text, n })
})

/** Plaque titles: the resume's award sentences, cut right down (the ribbon
 *  carries the placing). Anything not listed shows its full text. */
const SHORT: Record<string, string> = {
  'Berkeley Skydeck Pad 13 batch 20 alumnus': 'Berkeley SkyDeck Pad 13 Alumnus',
  '1st place award winner at Korea Investments & ESI hackathon (Pocket_dev) in SF': 'Korea Investments & ESI Hackathon in SF',
  '2nd place award winner at Berkeley Hackathon (NeuralNurse)': 'Berkeley Hackathon for NeuralNurse',
  'Hardware track hackathon award winner at SF Hacks 2024 (CleanMars)': 'SF Hacks 2024 Hardware Track for CleanMars',
  'Hackathon award winner at CloudFlare Hacks (Catchup)': 'Cloudflare Hacks for Catchup',
  'Neurotech project highlight and sponsor at Foothill and De Anza College': 'Neurotech Highlight at Foothill and De Anza',
  'UCSC UC Launch pitch competition winner': 'UCSC UC Launch Pitch Competition',
  "Professor's Personal Recommendation : Data Structures and Algorithms": "Professor's Recommendation in Data Structures",
}
const short = (text: string) => SHORT[text] ?? text

/** A short ribbon label taken from the award's own wording. */
function label(text: string) {
  const t = text.toLowerCase()
  if (t.startsWith('1st')) return '1ST PLACE'
  if (t.startsWith('2nd')) return '2ND PLACE'
  if (t.includes('alumnus') || t.includes('alum')) return 'ALUMNI'
  if (t.includes('recommendation')) return 'RECOMMENDED'
  if (t.includes('highlight')) return 'FEATURED'
  if (t.includes('winner')) return 'WINNER'
  return 'AWARD'
}

const ROW_H = 200                // each line; the ball spans it

const rows = ref<HTMLElement[]>([])
const progress = ref<number[]>(lines.map(() => 0))
const width = ref(1000)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const R = ROW_H / 2 - 10         // ball radius: covers the line's plaques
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

const ltrOf = (i: number) => i % 2 === 1                     // first line: right to left
const isLast = (i: number) => i === lines.length - 1
/** Where the last line's plaques end, measured from that line's start edge. */
const lastContentEnd = ref(0)
/** How far the ball's centre travels across line i. The last line's ball
 *  stops just past its plaques (or at the far edge if there's no room). */
function run(i: number) {
  const w = width.value
  if (!isLast(i)) return w + 2 * R
  return R + Math.min(lastContentEnd.value + R + 12, w - R)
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
const starts: (number | null)[] = lines.map(() => null)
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
  const last = rows.value[lines.length - 1]
  const content = last?.querySelector('.award__content')
  if (last && content) {
    const r = last.getBoundingClientRect()
    const items = [...content.querySelectorAll('.plaque')].map((el) => el.getBoundingClientRect())
    if (items.length) {
      const left = Math.min(...items.map((b) => b.left)) - r.left
      const right = Math.max(...items.map((b) => b.right)) - r.left
      lastContentEnd.value = ltrOf(lines.length - 1) ? right : r.width - left
    }
  }
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  if (reduced) {
    progress.value = lines.map(() => 1)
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
    </header>

    <ol class="awards__list">
      <li
        v-for="(line, i) in lines"
        :key="i"
        ref="rows"
        class="award"
        :style="{ height: `${ROW_H}px` }"
      >
        <div class="award__content" :style="{ clipPath: lane(i).clip }">
          <div v-for="item in line" :key="item.n" class="plaque">
            <svg class="plaque__wing" viewBox="0 0 120 130" aria-hidden="true">
              <path d="M120,58 C82,38 42,10 6,4 C26,30 60,52 120,78 Z" />
              <path d="M120,72 C84,62 46,44 12,44 C36,66 70,82 120,94 Z" />
              <path d="M120,88 C88,86 56,78 24,82 C48,98 80,106 120,108 Z" />
              <path d="M120,102 C94,106 70,106 44,116 C68,124 96,124 120,120 Z" />
            </svg>
            <div class="plaque__body">
              <span class="plaque__num">{{ String(item.n + 1).padStart(2, '0') }}</span>
              <p class="plaque__text">{{ short(item.text) }}</p>
              <span class="plaque__ribbon">{{ label(item.text) }}</span>
            </div>
            <svg class="plaque__wing plaque__wing--r" viewBox="0 0 120 130" aria-hidden="true">
              <path d="M120,58 C82,38 42,10 6,4 C26,30 60,52 120,78 Z" />
              <path d="M120,72 C84,62 46,44 12,44 C36,66 70,82 120,94 Z" />
              <path d="M120,88 C88,86 56,78 24,82 C48,98 80,106 120,108 Z" />
              <path d="M120,102 C94,106 70,106 44,116 C68,124 96,124 120,120 Z" />
            </svg>
          </div>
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
}

.awards__head h2 {
  margin: 0;
  font-size: clamp(1.1rem, 3.4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--page-ink-strong);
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
  justify-content: center;
  gap: clamp(1rem, 4vw, 4rem);
  padding: 0 clamp(0.85rem, 2vw, 1.6rem) 14px;
  box-sizing: border-box;
}

/* ---------- winged plaque: monochrome, uniform ---------- */

.plaque {
  display: flex;
  align-items: center;
  flex: 0 1 auto;
}

.plaque__wing {
  flex: none;
  width: clamp(38px, 4.4vw, 66px);
  height: auto;
  margin-right: -10px;            /* tuck the wing roots under the plaque */
  align-self: flex-start;
  margin-top: 6px;
}

.plaque__wing--r {
  transform: scaleX(-1);
  margin-right: 0;
  margin-left: -10px;
}

.plaque__wing path {
  fill: var(--color-red);
  stroke: var(--page-bg);
  stroke-width: 4;
  stroke-linejoin: round;
}

.plaque__body {
  position: relative;
  z-index: 1;
  box-sizing: border-box;
  width: clamp(140px, 15vw, 220px);
  height: 118px;
  display: grid;
  place-items: center;
  padding: 1.3rem 0.9rem 1.5rem;
  background: var(--page-bg);
  border: 3px solid var(--color-red);
  outline: 1px solid var(--color-red);
  outline-offset: -9px;
  text-align: center;
}

.plaque__num {
  position: absolute;
  top: -16px;
  left: 50%;
  transform: translateX(-50%);
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--color-red);
  color: var(--page-bg);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.plaque__text {
  margin: 0;
  font-size: clamp(0.7rem, 1.05vw, 0.95rem);
  font-weight: 800;
  line-height: 1.25;
  text-transform: uppercase;
  letter-spacing: -0.01em;
  color: var(--color-red);
}

.plaque__ribbon {
  position: absolute;
  bottom: -13px;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.3rem 0.9rem;
  background: var(--color-red);
  color: var(--page-bg);
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  white-space: nowrap;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0 50%);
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
