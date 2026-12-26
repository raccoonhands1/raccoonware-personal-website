<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { resume } from '../../data/resume'

// Awards and honors on a yarn web. One long strand makes long sweeping
// passes across the section — left to right, back right to left, left to
// right again — each pass crossing the one before (it turns around just
// off-screen), then a last stretch along the bottom curls up and stops. The
// winged plaques sit in the openings between the passes, on top of it. The bigger wins get
// bigger plaques. When the section first comes into view, a yarn ball rolls
// the whole route once, laying the web behind it; each plaque pops in as the
// ball passes it, and the ball eases out and rests at the end of the strand.

const awards = resume.achievements

/** Plaque titles: the resume's award sentences, cut down (the ribbon carries
 *  the placing). Anything not listed shows its full text. */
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

type Size = 'l' | 'm' | 's'
/** How much attention each award gets. */
function sizeOf(text: string): Size {
  const l = label(text)
  if (l === '1ST PLACE' || l === '2ND PLACE' || l === 'ALUMNI') return 'l'
  if (l === 'WINNER') return 'm'
  return 's'
}

/** Openings in the web (centre x, y as fractions of the section), by size. */
const SLOTS: Record<Size, [number, number][]> = {
  l: [[0.19, 0.28], [0.55, 0.36], [0.76, 0.1]],
  m: [[0.86, 0.58], [0.12, 0.6], [0.47, 0.83], [0.3, 0.08]],
  s: [[0.22, 0.86], [0.9, 0.93], [0.68, 0.62], [0.05, 0.08]],
}

/** Phones: one column, the plaques stepping down the page left and right. */
const SLOTS_NARROW: Record<Size, [number, number][]> = {
  l: [[0.44, 0.05], [0.56, 0.29], [0.44, 0.53]],
  m: [[0.56, 0.17], [0.44, 0.41], [0.56, 0.65]],
  s: [[0.44, 0.77], [0.56, 0.89], [0.5, 0.97]],
}

const narrow = ref(false)

const placed = computed(() => {
  const slots = narrow.value ? SLOTS_NARROW : SLOTS
  const used: Record<Size, number> = { l: 0, m: 0, s: 0 }
  let overflow = 0
  return awards.map((text, n) => {
    const size = sizeOf(text)
    const slot = slots[size][used[size]++]
    // more awards than openings: they line up below the web
    const [x, y] = slot ?? [0.2 + 0.3 * (overflow % 3), 1.12 + 0.2 * Math.floor(overflow++ / 3)]
    return { text, n, size, x, y }
  })
})
const extraRows = computed(() => Math.max(0, ...placed.value.map((p) => Math.ceil((p.y - 1) / 0.2))))

/** The strand's route (fractions of the section). Points past 0 or 1 are
 *  off-screen turnarounds; the section clips them. */
const ROUTE: [number, number][] = [
  // pass 1: top left, sweeping down to the right
  [-0.1, 0.0], [0.25, 0.09], [0.55, 0.19], [0.85, 0.27], [1.08, 0.3],
  [1.16, 0.26], [1.08, 0.22],
  // pass 2: right to left, down, crossing pass 1 near the right
  [0.8, 0.33], [0.5, 0.52], [0.2, 0.7], [-0.08, 0.84],
  [-0.17, 0.66], [-0.08, 0.38],
  // pass 3: left to right, down, crossing pass 2 in the middle
  [0.02, 0.37], [0.22, 0.47], [0.5, 0.56], [0.78, 0.7], [1.08, 0.9],
  [1.12, 1.08], [0.5, 1.12], [-0.08, 0.95],
  // last stretch: along the bottom, curling up, stopping short
  [0.2, 0.985], [0.45, 1.0], [0.63, 0.96], [0.76, 0.87], [0.79, 0.83],
]

/** Phones: the same crossing passes, stacked down a tall column. Each pass
 *  runs corner to corner, the turnaround climbs back a little, so the next
 *  pass crosses it. */
const ROUTE_NARROW: [number, number][] = (() => {
  const r: [number, number][] = [[-0.1, 0.0]]
  let y = 0.0
  for (let k = 0; y + 0.16 < 0.92; k++, y += 0.1) {
    const [a, b] = k % 2 ? [1.08, -0.08] : [-0.08, 1.08]
    const turn = k % 2 ? -0.16 : 1.16
    r.push(
      [a + (b - a) * 0.33, y + 0.05],
      [a + (b - a) * 0.66, y + 0.11],
      [b, y + 0.16], [turn, y + 0.13], [b, y + 0.1],
    )
  }
  r.push([0.22, 0.975], [0.48, 0.995], [0.66, 0.965], [0.76, 0.93])
  return r
})()

const root = ref<HTMLElement | null>(null)
const strand = ref<SVGPathElement | null>(null)
const size = ref({ w: 1000, h: 700 })
const ballR = computed(() => (narrow.value ? 34 : 50))

/** Catmull-Rom through the route, with a little unevenness, as cubic Béziers. */
const d = computed(() => {
  const { w, h } = size.value
  const pts = (narrow.value ? ROUTE_NARROW : ROUTE).map(([x, y], i) => [
    x * w + 6 * Math.sin(i * 2.3),
    y * h + 6 * Math.cos(i * 1.7),
  ])
  let out = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    out += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return out
})

// ---- the entry: the ball rolls the route once, laying the strand ----
const total = ref(1)
const laid = ref(0)                 // strand length laid so far
const ball = ref({ x: -100, y: -100, angle: 0, show: false })
const revealAt = ref<number[]>([])  // strand length at which each plaque appears
const DURATION = 6500
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
let raf = 0
let t0 = 0
let played = false
let observer: IntersectionObserver | null = null

// steady pace, easing out only at the very end as the ball comes to rest
const pace = (t: number) =>
  t < 0.85 ? (t / 0.85) * 0.93 : 0.93 + 0.07 * (1 - Math.pow(1 - (t - 0.85) / 0.15, 3))

function measure() {
  if (!root.value) return
  const w = root.value.clientWidth
  narrow.value = w < 700
  // taller than wide-ish: room to breathe between the passes; on phones a
  // tall column
  size.value = { w, h: Math.round(w * (narrow.value ? 3.1 : 1.02)) }
  nextTick(() => {
    const path = strand.value
    if (!path) return
    total.value = path.getTotalLength()
    // each plaque appears when the strand passes closest to it
    const N = 400
    const samples = Array.from({ length: N + 1 }, (_, k) => {
      const p = path.getPointAtLength((total.value * k) / N)
      return [p.x, p.y, (total.value * k) / N]
    })
    revealAt.value = placed.value.map((pl) => {
      if (pl.y > 1) return total.value
      const px = pl.x * size.value.w, py = pl.y * size.value.h
      let best = samples[0]
      for (const s of samples) if (Math.hypot(s[0] - px, s[1] - py) < Math.hypot(best[0] - px, best[1] - py)) best = s
      return best[2]
    })
    if (reduced || (played && !raf)) place(total.value)
  })
}

function place(len: number) {
  const path = strand.value
  if (!path) return
  const p = path.getPointAtLength(len)
  ball.value = { x: p.x, y: p.y, angle: (len / ballR.value) * (180 / Math.PI), show: true }
  laid.value = len
}

function tick(now: number) {
  const t = Math.min((now - t0) / DURATION, 1)
  place(total.value * pace(t))
  raf = t < 1 ? requestAnimationFrame(tick) : 0
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  if (reduced) return
  observer = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || played) return
    played = true
    t0 = performance.now()
    raf = requestAnimationFrame(tick)
    observer?.disconnect()
  }, { threshold: 0.25 })
  if (root.value) observer.observe(root.value)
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
      <h2>AWARDS AND HONORS</h2>
    </header>

    <div
      ref="root"
      class="web"
      :style="{ height: `${size.h * (1 + 0.2 * extraRows)}px` }"
    >
      <!-- the strand, under the plaques -->
      <svg class="web__strand" :viewBox="`0 0 ${size.w} ${size.h}`" aria-hidden="true">
        <path
          ref="strand"
          class="trail"
          :d="d"
          :style="{ strokeDasharray: `${total}`, strokeDashoffset: `${total - laid}` }"
        />
      </svg>

      <div
        v-for="pl in placed"
        :key="pl.n"
        class="plaque"
        :class="[`plaque--${pl.size}`, { 'plaque--on': laid >= (revealAt[pl.n] ?? Infinity) - 1 }]"
        :style="{ left: `${pl.x * 100}%`, top: `${pl.y * size.h}px` }"
      >
        <svg class="plaque__wing" viewBox="0 0 120 130" aria-hidden="true">
          <path d="M120,58 C82,38 42,10 6,4 C26,30 60,52 120,78 Z" />
          <path d="M120,72 C84,62 46,44 12,44 C36,66 70,82 120,94 Z" />
          <path d="M120,88 C88,86 56,78 24,82 C48,98 80,106 120,108 Z" />
          <path d="M120,102 C94,106 70,106 44,116 C68,124 96,124 120,120 Z" />
        </svg>
        <div class="plaque__body">
          <span class="plaque__num">{{ String(pl.n + 1).padStart(2, '0') }}</span>
          <p class="plaque__text">{{ short(pl.text) }}</p>
          <span class="plaque__ribbon">{{ label(pl.text) }}</span>
        </div>
        <svg class="plaque__wing plaque__wing--r" viewBox="0 0 120 130" aria-hidden="true">
          <path d="M120,58 C82,38 42,10 6,4 C26,30 60,52 120,78 Z" />
          <path d="M120,72 C84,62 46,44 12,44 C36,66 70,82 120,94 Z" />
          <path d="M120,88 C88,86 56,78 24,82 C48,98 80,106 120,108 Z" />
          <path d="M120,102 C94,106 70,106 44,116 C68,124 96,124 120,120 Z" />
        </svg>
      </div>

      <!-- the ball, over everything -->
      <svg class="web__ball" :viewBox="`0 0 ${size.w} ${size.h}`" aria-hidden="true">
        <g v-if="ball.show" :transform="`translate(${ball.x} ${ball.y}) rotate(${ball.angle}) scale(${ballR / 100})`">
          <defs>
            <clipPath id="web-ball"><circle r="100" /></clipPath>
            <clipPath id="web-ballL"><path d="M40,-112 C10,-20 -40,40 -150,132 L-220,220 L-220,-220 L40,-220 Z" /></clipPath>
            <clipPath id="web-ballR"><path d="M136,-112 C106,-20 56,40 -54,148 L-54,220 L220,220 L220,-112 Z" /></clipPath>
          </defs>
          <!-- solid yarn; the gaps between bands are drawn in the dark colour -->
          <g clip-path="url(#web-ball)" class="yarn">
            <circle r="100" class="yarn__base" />
            <g clip-path="url(#web-ballL)">
              <path v-for="k in 11" :key="`l${k}`" class="yarn__line" :d="`M-150,${-202 + k * 32} L80,${-72 + k * 32}`" />
            </g>
            <g clip-path="url(#web-ballR)">
              <path v-for="k in 11" :key="`r${k}`" class="yarn__line" :d="`M150,${-195 + k * 31} L-60,${-81 + k * 31}`" />
            </g>
            <template v-for="k in 5" :key="`m${k}`">
              <path class="yarn__gap" :d="`M${16 + k * 24},${-112} C${-14 + k * 24},${-20} ${-64 + k * 24},${40} ${-174 + k * 24},${128 + k * 4}`" />
              <path :d="`M${16 + k * 24},${-112} C${-14 + k * 24},${-20} ${-64 + k * 24},${40} ${-174 + k * 24},${128 + k * 4}`" />
            </template>
          </g>
        </g>
      </svg>
    </div>
  </section>
</template>

<style scoped>
.awards {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  padding-bottom: clamp(1.5rem, 5vh, 4rem);
}

.awards__head {
  padding: clamp(0.9rem, 2.5vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
}

.awards__head h2 {
  margin: 0;
  font-size: clamp(1.1rem, 3.4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--page-ink-strong);
}

/* ---------- the web ---------- */

.web {
  position: relative;
  overflow: hidden;        /* the strand turns around off-screen */
}

.web__strand,
.web__ball {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.web__ball {
  z-index: 2;
}

.trail {
  fill: none;
  stroke: var(--color-red);
  stroke-width: 6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* ---------- winged plaque: monochrome; three sizes ---------- */

.plaque {
  --w: 210px;
  --h: 116px;
  --wing: 62px;
  --text: 0.82rem;
  position: absolute;
  z-index: 1;
  display: flex;
  align-items: center;
  transform: translate(-50%, -50%) scale(0.6);
  opacity: 0;
  transition: transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 160ms linear;
}

.plaque--on {
  transform: translate(-50%, -50%);
  opacity: 1;
}

.plaque--l { --w: clamp(190px, 19vw, 280px); --h: clamp(110px, 10.5vw, 152px); --wing: clamp(52px, 6vw, 88px); --text: clamp(0.8rem, 1.25vw, 1.15rem); }
.plaque--m { --w: clamp(150px, 14vw, 210px); --h: clamp(92px, 8vw, 116px); --wing: clamp(40px, 4.4vw, 64px); --text: clamp(0.66rem, 0.95vw, 0.86rem); }
.plaque--s { --w: clamp(120px, 11vw, 165px); --h: clamp(78px, 6.5vw, 94px); --wing: clamp(32px, 3.4vw, 48px); --text: clamp(0.56rem, 0.78vw, 0.7rem); }

.plaque__wing {
  flex: none;
  width: var(--wing);
  height: auto;
  margin-right: -8px;
  align-self: flex-start;
  margin-top: 4px;
}

.plaque__wing--r {
  transform: scaleX(-1);
  margin-right: 0;
  margin-left: -8px;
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
  width: var(--w);
  height: var(--h);
  display: grid;
  place-items: center;
  padding: 1.1rem 0.8rem 1.3rem;
  background: var(--page-bg);
  border: 3px solid var(--color-red);
  outline: 1px solid var(--color-red);
  outline-offset: -9px;
  text-align: center;
}

.plaque__num {
  position: absolute;
  top: -15px;
  left: 50%;
  transform: translateX(-50%);
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--color-red);
  color: var(--page-bg);
  font-size: 0.66rem;
  font-weight: 800;
}

.plaque__text {
  margin: 0;
  font-size: var(--text);
  font-weight: 800;
  line-height: 1.25;
  text-transform: uppercase;
  color: var(--color-red);
}

.plaque__ribbon {
  position: absolute;
  bottom: -12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.28rem 0.85rem;
  background: var(--color-red);
  color: var(--page-bg);
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  white-space: nowrap;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0 50%);
}

/* ---------- the ball ---------- */

.yarn path {
  fill: none;
  stroke: var(--color-red);
  stroke-width: 21;
  stroke-linecap: round;
}

.yarn path.yarn__gap {
  stroke: var(--page-bg);
  stroke-width: 29;
}

.yarn path.yarn__line {
  stroke: var(--page-bg);
  stroke-width: 8;
  stroke-linecap: butt;
}

.yarn__base {
  fill: var(--color-red);
}

@media (max-width: 700px) {
  .plaque--l { --w: 200px; --h: 112px; --wing: 52px; --text: 0.9rem; }
  .plaque--m { --w: 180px; --h: 100px; --wing: 46px; --text: 0.8rem; }
  .plaque--s { --w: 170px; --h: 92px; --wing: 40px; --text: 0.74rem; }
  .plaque__ribbon { font-size: 0.64rem; }
}

@media (prefers-reduced-motion: reduce) {
  .plaque {
    transition: none;
  }
}
</style>
