<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { WORK } from '../../data/work'

// SHOWCASE: one project at a time, front and centre, as a poster. The others
// stand to either side on the inside of a cylinder, angled away and dimmed.
//
// Desktop: the section pins and scrolling the page turns the ring; drag it,
// or click a side poster to bring it round. It always comes to rest on one.
// Phones: no pinning; swipe sideways, with momentum, and it snaps.

// Titles fill the poster's width: CamelCase names break at the capital
// (Neural / Nurse) and the size follows the longest piece (mono glyphs are
// ~0.54em wide at this letter-spacing).
const projects = WORK.map((p, i) => {
  const parts = p.title.split(/(?<=[a-z])(?=[A-Z])/)
  const longest = Math.max(...parts.map((w) => w.length))
  return {
    ...p,
    no: String(i + 1).padStart(2, '0'),
    parts,
    titleSize: `${Math.min(26, 88 / (longest * 0.54)).toFixed(2)}cqw`,
    bars: barcode(p.title),
  }
})
const N = projects.length
const pad = (n: number) => String(n).padStart(2, '0')

function barcode(title: string) {
  const out: { x: number; w: number }[] = []
  let x = 0
  for (const ch of (title + title).toUpperCase()) {
    const c = ch.charCodeAt(0)
    const w = 1 + (c % 3)
    out.push({ x, w })
    x += w + 1 + ((c >> 2) % 2)
  }
  return { bars: out, width: x }
}

// ---------- state ----------
const root = ref<HTMLElement | null>(null)
const ring = ref<HTMLElement | null>(null)
const offset = ref(0)          // which poster is centred, fractional while moving
let target = 0                 // where offset is heading
const cardW = ref(420)         // measured poster width, px
const pinned = ref(true)       // desktop layout
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const current = computed(() => Math.max(0, Math.min(N - 1, Math.round(offset.value))))

const STEP = 30                // degrees between posters on the ring

function posterStyle(i: number) {
  const d = i - offset.value
  const phi = (d * STEP * Math.PI) / 180
  const spacing = cardW.value * 1.12
  const R = spacing / (2 * Math.sin((STEP * Math.PI) / 360))
  const x = R * Math.sin(phi)
  const z = R * (1 - Math.cos(phi)) * 0.55
  const a = Math.abs(d)
  return {
    transform: `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${(-d * STEP).toFixed(2)}deg)`,
    opacity: a > 2.4 ? 0 : 1,
    zIndex: String(100 - Math.round(a * 10)),
    '--shade': Math.min(0.6, a * 0.45).toFixed(3),
    pointerEvents: (a > 2.4 ? 'none' : 'auto') as 'none' | 'auto',
  }
}

// ---------- the loop: ease offset toward target ----------
let raf = 0
function frame() {
  const diff = target - offset.value
  if (Math.abs(diff) < 0.0005) {
    offset.value = target
    raf = 0
    return
  }
  offset.value += reduced ? diff : diff * 0.14
  raf = requestAnimationFrame(frame)
}
function kick() { if (!raf) raf = requestAnimationFrame(frame) }

// ---------- desktop: page scroll turns the ring ----------
function scrollRange() {
  const el = root.value!
  const top = el.getBoundingClientRect().top + window.scrollY
  const travel = el.offsetHeight - window.innerHeight
  return { top, travel, per: travel / Math.max(1, N - 1) }
}

let snapTimer = 0
function onScroll() {
  if (!pinned.value || !root.value) return
  const { top, travel } = scrollRange()
  const p = Math.max(0, Math.min(1, (window.scrollY - top) / Math.max(1, travel)))
  target = p * (N - 1)
  kick()
  clearTimeout(snapTimer)
  if (!dragging) snapTimer = window.setTimeout(snapScroll, 160)
}

// come to rest on a poster: nudge the page to the nearest one
function snapScroll() {
  if (!pinned.value || !root.value) return
  const { top, travel, per } = scrollRange()
  const y = window.scrollY
  if (y < top - 2 || y > top + travel + 2) return   // only while pinned
  const i = Math.round((y - top) / per)
  const to = top + i * per
  if (Math.abs(to - y) > 2) window.scrollTo({ top: to, behavior: reduced ? 'auto' : 'smooth' })
}

function go(i: number) {
  if (pinned.value && root.value) {
    const { top, per } = scrollRange()
    window.scrollTo({ top: top + i * per, behavior: reduced ? 'auto' : 'smooth' })
  } else {
    target = Math.max(0, Math.min(N - 1, i))
    kick()
  }
}

// ---------- drag (desktop) / swipe (phones) ----------
let dragging = false
let moved = 0
let startX = 0, lastX = 0, lastT = 0, vel = 0, startOffset = 0, startScroll = 0

function onDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  dragging = true
  moved = 0
  startX = lastX = e.clientX
  lastT = performance.now()
  vel = 0
  startOffset = offset.value
  startScroll = window.scrollY
  ring.value?.setPointerCapture(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!dragging) return
  const now = performance.now()
  const dx = e.clientX - startX
  moved = Math.max(moved, Math.abs(dx))
  vel = (e.clientX - lastX) / Math.max(1, now - lastT)   // px per ms
  lastX = e.clientX
  lastT = now
  const cards = -dx / (cardW.value * 1.12)
  if (pinned.value) {
    const { per } = scrollRange()
    window.scrollTo({ top: startScroll + cards * per, behavior: 'auto' })
  } else {
    target = Math.max(-0.35, Math.min(N - 0.65, startOffset + cards))
    offset.value = target
  }
}

function onUp(e: PointerEvent) {
  if (!dragging) return
  dragging = false
  ring.value?.releasePointerCapture?.(e.pointerId)
  if (moved < 6) return            // a click; the poster's own handler runs
  const fling = (-vel * 180) / (cardW.value * 1.12)   // momentum, in posters
  const i = Math.max(0, Math.min(N - 1, Math.round(offset.value + fling)))
  go(i)
}

function onPosterClick(i: number, e: MouseEvent) {
  if (moved >= 6) { e.preventDefault(); return }   // the end of a drag
  if (i !== current.value) { e.preventDefault(); go(i) }
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') go(Math.min(N - 1, current.value + 1))
  else if (e.key === 'ArrowLeft') go(Math.max(0, current.value - 1))
}

// ---------- layout ----------
function measure() {
  pinned.value = window.matchMedia('(min-width: 701px) and (pointer: fine)').matches
  const el = ring.value?.querySelector<HTMLElement>('.poster')
  if (el) cardW.value = el.offsetWidth
  onScroll()
}

onMounted(() => {
  measure()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', measure)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', measure)
  cancelAnimationFrame(raf)
  clearTimeout(snapTimer)
})
</script>

<template>
  <section
    ref="root"
    class="work"
    :class="{ 'work--pinned': pinned }"
    :style="pinned ? { height: `calc(100dvh + ${(N - 1) * 60}dvh)` } : undefined"
  >
    <div class="stage">
      <header class="work__head">
        <h2>SHOWCASE</h2>
        <span class="work__hint">{{ pinned ? 'SCROLL * DRAG * CLICK' : 'SWIPE' }}</span>
      </header>

      <div
        ref="ring"
        class="ring"
        tabindex="0"
        aria-roledescription="carousel"
        aria-label="Projects"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @keydown="onKey"
      >
        <article
          v-for="(p, i) in projects"
          :key="p.title"
          class="poster"
          :class="{ 'poster--on': i === current }"
          :style="posterStyle(i)"
          :aria-hidden="i !== current"
          @click="onPosterClick(i, $event)"
        >
          <div class="poster__top">
            <span>{{ p.no }} / {{ pad(N) }}</span>
            <svg class="poster__cat" viewBox="0 0 32 32" aria-hidden="true">
              <path
                fill-rule="evenodd"
                d="M3.2 4.6 C6.6 5.4 9.2 7.2 11 9.4 C14.2 8.8 17.8 8.8 21 9.4 C22.8 7.2 25.4 5.4 28.8 4.6 C29.4 9 29.4 14.5 29.2 19.4 C28.9 25.4 23.4 29.3 16 29.3 C8.6 29.3 3.1 25.4 2.8 19.4 C2.6 14.5 2.6 9 3.2 4.6 Z M6.3 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z M17.9 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z"
              />
            </svg>
            <span>{{ p.status }}</span>
          </div>

          <h3 class="poster__title" :style="{ fontSize: p.titleSize }" :aria-label="p.title">
            <span v-for="w in p.parts" :key="w">{{ w }}</span>
          </h3>
          <p class="poster__line">{{ p.line }}</p>

          <div class="poster__stamp">
            <strong>{{ p.stamp[0] }}</strong>
            <small>{{ p.stamp[1] }}</small>
          </div>

          <dl class="poster__specs">
            <div v-for="[k, v] in p.specs" :key="k">
              <dt>{{ k }}</dt>
              <dd>{{ v }}</dd>
            </div>
          </dl>

          <div class="poster__foot">
            <svg class="poster__code" :viewBox="`0 0 ${p.bars.width} 10`" preserveAspectRatio="none" aria-hidden="true">
              <rect v-for="(b, k) in p.bars.bars" :key="k" :x="b.x" :width="b.w" y="0" height="10" />
            </svg>
            <a
              v-if="p.href"
              class="poster__link"
              :href="p.href"
              target="_blank"
              rel="noopener"
              :tabindex="i === current ? 0 : -1"
            >VISIT ↗</a>
          </div>
        </article>
      </div>

      <nav class="work__index" aria-label="Choose a project">
        <button
          v-for="(p, i) in projects"
          :key="p.title"
          type="button"
          :class="{ on: i === current }"
          :aria-current="i === current"
          @click="go(i)"
        >
          <span>{{ p.no }}</span>{{ p.title.toUpperCase() }}
        </button>
      </nav>
    </div>
  </section>
</template>

<style scoped>
.work {
  position: relative;
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  border-top: 1px solid var(--page-ink);
}

/* desktop: the stage holds still while the page scroll turns the ring */
.stage {
  display: flex;
  flex-direction: column;
}

.work--pinned .stage {
  position: sticky;
  top: 0;
  height: 100dvh;
}

.work__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(0.9rem, 2.5vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
}

.work__head h2 {
  margin: 0;
  font-size: clamp(1.1rem, 3.4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--page-ink-strong);
}

.work__hint {
  font-size: clamp(0.6rem, 0.75vw, 0.72rem);
  letter-spacing: 0.22em;
}

/* ---------- the ring ---------- */

.ring {
  position: relative;
  flex: 1;
  min-height: 0;
  perspective: 1600px;
  perspective-origin: 50% 50%;
  overflow: hidden;
  cursor: grab;
  touch-action: pan-y;     /* vertical page scroll stays native; sideways is ours */
  user-select: none;
  outline: none;
}

.ring:active { cursor: grabbing; }

.work:not(.work--pinned) .ring {
  height: calc(72vw * 4 / 3 + 3rem);
  flex: none;
}

/* ---------- a poster ---------- */

.poster {
  --shade: 0;
  position: absolute;
  left: 50%;
  top: 50%;
  height: min(86%, 640px);
  aspect-ratio: 3 / 4;
  max-width: 82vw;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  padding: 5cqw 5.5cqw 5cqw;
  box-sizing: border-box;
  background: var(--color-red);
  color: var(--color-black);
  transform-style: preserve-3d;
  will-change: transform;
  cursor: pointer;
}

.poster--on { cursor: inherit; }

/* paper: a faint fold across the middle, and the side posters fall into
   shade as they turn away */
.poster::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(100deg, transparent 46%, rgb(0 0 0 / 0.06) 50%, transparent 54%),
    rgb(8 8 8 / var(--shade));
}

.poster__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 2.4cqw;
  border-bottom: 1px solid var(--color-black);
  font-size: max(0.6rem, 2.6cqw);
  font-weight: 700;
  letter-spacing: 0.2em;
}

.poster__cat {
  width: 6cqw;
  height: 6cqw;
}

.poster__cat path { fill: var(--color-pure-black); }

.poster__title {
  margin: 4cqw 0 2.4cqw;
  font-size: 17cqw;
  font-weight: 800;
  line-height: 0.88;
  letter-spacing: -0.06em;
  color: var(--color-pure-black);
  display: flex;
  flex-direction: column;
}

.poster__line {
  margin: 0;
  max-width: 34ch;
  font-size: max(0.72rem, 3.3cqw);
  line-height: 1.5;
}

.poster__stamp {
  align-self: flex-end;
  margin: auto 1cqw 4cqw 0;
  display: grid;
  justify-items: center;
  gap: 0.6cqw;
  padding: 2cqw 3cqw;
  border: 3px double var(--color-pure-black);
  outline: 2px solid var(--color-pure-black);
  outline-offset: 3px;
  transform: rotate(-7deg);
  color: var(--color-pure-black);
}

.poster__stamp strong {
  font-size: max(0.8rem, 4.4cqw);
  font-weight: 800;
  letter-spacing: 0.04em;
}

.poster__stamp small {
  font-size: max(0.55rem, 2.2cqw);
  letter-spacing: 0.18em;
}

.poster__specs {
  margin: 0;
}

.poster__specs div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.3cqw 0;
  border-top: 1px solid var(--color-black);
  font-size: max(0.6rem, 2.5cqw);
  letter-spacing: 0.14em;
}

.poster__specs dd { margin: 0; font-weight: 700; text-align: right; }

.poster__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 2.4cqw;
  border-top: 1px solid var(--color-black);
}

.poster__code {
  width: 28cqw;
  height: 4cqw;
}

.poster__code rect { fill: var(--color-black); }

.poster__link {
  padding: 1.2cqw 2.2cqw;
  border: 1px solid var(--color-black);
  color: var(--color-black);
  text-decoration: none;
  font-size: max(0.62rem, 2.4cqw);
  font-weight: 700;
  letter-spacing: 0.2em;
}

.poster__link:hover,
.poster__link:focus-visible {
  background: var(--color-black);
  color: var(--color-red);
}

/* ---------- index ---------- */

.work__index {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-top: 1px solid var(--page-ink);
}

.work__index button {
  padding: 0.9rem clamp(0.6rem, 1.6vw, 1.2rem);
  border: 0;
  border-right: 1px solid var(--page-ink);
  background: none;
  color: var(--page-ink);
  font: 700 clamp(0.6rem, 0.8vw, 0.75rem) / 1 var(--font-mono);
  letter-spacing: 0.18em;
  text-align: left;
  cursor: pointer;
}

.work__index button:last-child { border-right: 0; }
.work__index button span { margin-right: 0.8em; font-weight: 400; }

.work__index button.on,
.work__index button:hover,
.work__index button:focus-visible {
  background: var(--color-red);
  color: var(--color-black);
}

@media (max-width: 700px) {
  .work__index { grid-template-columns: 1fr 1fr; }
  .work__index button { border-bottom: 1px solid var(--page-ink); font-size: 0.68rem; }
  .work__index button:nth-child(2n) { border-right: 0; }
  .poster { height: auto; width: 72vw; }   /* the next poster peeks in at the edge */
}
</style>
