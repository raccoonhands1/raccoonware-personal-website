<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import RiveCanvas from '../rive/RiveCanvas.vue'
import SiteBar from '../layout/SiteBar.vue'
import Ticker from './Ticker.vue'
import MusicPlayer from './MusicPlayer.vue'

// Intro runs as a chain: the cat's own entrance plays inside the .riv (it
// pops in while its bolts strike out from their tips), then the ruler spins
// its ticks down to rest, then the panel slides in and its contents flicker
// up — the last two overlapping. Each stage starts the next, so a slow .riv delays the
// sequence rather than desyncing it; if the file never loads at all, the
// fallback runs it anyway.
// How long after the .riv loads before the ruler starts. The intro holds
// for 0.5s (to ride out page-load jank), then the white bolt lands; the
// panel starts building as the cat slides in.
const CAT_FADE = 900
// The ruler keeps settling for RULER_SETTLE, but the panel comes in partway
// through rather than queueing behind it — the two stages overlap.
const RULER_LEAD = 520
const RULER_SETTLE = 1300

const shown = ref(false)   // the cat is on screen
const ruling = ref(false)  // the ruler is spinning up
const ready = ref(false)   // everything else may come in

const timers: number[] = []


function onArtboard() {
  if (shown.value) return
  shown.value = true
  timers.forEach(window.clearTimeout)
  timers.length = 0

  timers.push(window.setTimeout(() => {
    ruling.value = true
    timers.push(window.setTimeout(() => (ready.value = true), RULER_LEAD))
  }, CAT_FADE))
}

onMounted(() => {
  timers.push(window.setTimeout(onArtboard, 2500))
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.addEventListener('scroll', onScroll, { passive: true })
  }
})

onBeforeUnmount(() => {
  timers.forEach(window.clearTimeout)
  window.removeEventListener('scroll', onScroll)
})

// Scroll depth: as the hero scrolls away, the .riv's `depth` animation is
// scrubbed with it (0s at the top, 1s once the hero has left), so the
// foreground bolts rise faster than the cat and the stars drift back.
const hero = ref<HTMLElement | null>(null)
const art = ref<InstanceType<typeof RiveCanvas> | null>(null)
let depthQueued = false
function onScroll() {
  if (depthQueued) return
  depthQueued = true
  requestAnimationFrame(() => {
    depthQueued = false
    const h = hero.value?.offsetHeight || window.innerHeight
    const p = Math.min(Math.max(window.scrollY / h, 0), 1)
    art.value?.scrub('depth', p)
  })
}

// One line now, so no index numbers.
const statement = [
  { index: '', text: 'BUILD SOMETHING BETTER.' },
]

/** Nothing to show (no Last.fm set up, or it's down): leave the space empty. */
const hasMusic = ref(true)

const narrow = window.matchMedia('(max-width: 700px)')   // the phone layout, below
const phone = ref(narrow.matches)
const onNarrow = () => (phone.value = narrow.matches)
onMounted(() => narrow.addEventListener('change', onNarrow))
onBeforeUnmount(() => narrow.removeEventListener('change', onNarrow))

const ticker = [
  'SOFTWARE ENGINEER',
  '0110111110',
  'TYPESCRIPT * VUE * RIVE',
  '1101000111',
  'C++ * PYTHON * OPENCV * LINUX',
]
</script>

<template>
  <section
    ref="hero"
    class="hero"
    :class="{ 'hero--shown': shown, 'hero--ruled': ruling, 'hero--ready': ready }"
    :style="{ '--ruler-settle': `${RULER_SETTLE}ms` }"
  >
    <!-- Arrives first: ticks spin down and decelerate to a stop. -->
    <div class="ruler">
      <span class="ruler__label">PORTFOLIO — 2026</span>
    </div>

    <div class="col">
      <SiteBar />

      <Ticker :items="ticker" :duration="44" />

      <div class="col__center">
      <h1 class="name">
        <span>CLAYTON</span>
        <span>CRUSE</span>
      </h1>

      <ol class="statement">
        <li v-for="line in statement" :key="line.index">
          <span v-if="line.index" class="statement__index">{{ line.index }}</span>
          <span class="statement__text">{{ line.text }}</span>
        </li>
      </ol>

      <!-- phones: moved (not remounted, so a song survives rotating) below the cat -->
      <Teleport defer to="#hero-foot" :disabled="!phone">
        <MusicPlayer v-if="hasMusic" class="music" @empty="hasMusic = false" />
      </Teleport>
      </div>
    </div>

    <!-- The cat owns the whole right-hand side, top to bottom. -->
    <div class="art">
      <RiveCanvas
        ref="art"
        src="/cat-follow-mouse.riv"
        fit="Contain"
        alignment="Center"
        forward-pointer
        @load="onArtboard(); onScroll()"
        @error="onArtboard"
      />
      <span class="art__caption">FIG. 01 — LIGHTNING CAT<a class="art__fn" href="#fn-illustration" aria-label="Footnote: original illustration">†</a></span>
    </div>

    <div id="hero-foot" class="foot" />
  </section>
</template>

<style scoped>
.hero {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  /* Exactly one screen, less the frame it sits inside. Definite (not just
     min-), or the canvas inside resolves height:100% to auto and collapses. */
  height: calc(100dvh - var(--frame-gutter) * 2);
  display: grid;
  /* ruler | content | cat */
  grid-template-columns: auto minmax(0, 1fr) minmax(0, 0.95fr);
  /* Without this the single implicit row is auto-sized, and the vertical
     tickers' max-content track stretches it to thousands of pixels — which
     pushes the spine name and the cat far below the fold. */
  grid-template-rows: minmax(0, 1fr);
  overflow: hidden;
}

/* ---------- intro: cat, then ruler, then the rest ---------- */

/* 1. The cat's entrance is animated in the .riv itself (Timeline 1), so the
   canvas is never faded or moved by CSS — that would hide the first frames. */

/* 2. Then the ruler appears and spins its ticks down to rest. */
.ruler {
  opacity: 0;
}

.hero--ruled .ruler {
  animation:
    ruler-fade 220ms ease-out both,
    ruler-settle var(--ruler-settle) cubic-bezier(0.08, 0.82, 0.17, 1) both;
}

.ruler__label {
  opacity: 0;
}

.hero--ruled .ruler__label {
  animation: flicker-in 420ms steps(1, end) 1120ms both;
}

@keyframes ruler-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* 50 tick periods of travel, decelerating to rest on the grid. */
@keyframes ruler-settle {
  from { background-position: right -600px; }
  to { background-position: right 0; }
}

/* 3. Then the panel slides in from the left... */
.col {
  transform: translate3d(-100%, 0, 0);
  transition: transform 620ms cubic-bezier(0.22, 1, 0.36, 1) 120ms;
}

.hero--ready .col {
  transform: none;
}

/* ...and its bands strike on one by one once it has arrived. */
.col > *,
.foot,
.art__caption {
  opacity: 0;
}

.hero--ready .col > *,
.hero--ready .foot,
.hero--ready .art__caption {
  animation: flicker-in 460ms steps(1, end) both;
}

.hero--ready .col > *:nth-child(1) { animation-delay: 700ms; }
.hero--ready .col > *:nth-child(2) { animation-delay: 770ms; }
.hero--ready .col > *:nth-child(3) { animation-delay: 840ms; }
.hero--ready .col > *:nth-child(4) { animation-delay: 910ms; }
.hero--ready .col > *:nth-child(5) { animation-delay: 980ms; }
.hero--ready .col > *:nth-child(6) { animation-delay: 1050ms; }
.hero--ready .col > *:nth-child(7) { animation-delay: 1120ms; }
.hero--ready .col > *:nth-child(8) { animation-delay: 1190ms; }

/* The plate caption strikes in with the rest of the copy. */
.hero--ready .art__caption,
.hero--ready .foot { animation-delay: 980ms; }

@keyframes flicker-in {
  0%, 8%    { opacity: 0; }
  9%, 14%   { opacity: 1; }
  15%, 21%  { opacity: 0; }
  22%, 34%  { opacity: 1; }
  35%, 40%  { opacity: 0.25; }
  41%, 57%  { opacity: 1; }
  58%, 63%  { opacity: 0; }
  64%, 100% { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .col {
    transition: none;
    transform: none;
  }

  .ruler,
  .ruler__label,
  .col > *,
  .foot,
  .art__caption {
    opacity: 1;
    transform: none;
    animation: none;
    transition: none;
  }
}

/* ---------- ruler ---------- */

.ruler {
  position: relative;
  width: 2.4rem;
  border-right: 1px solid var(--page-ink);
  /* Hairline ticks every 12px — ruled-paper texture along the outside edge.
     Tiled (rather than one full-height gradient) so the intro scroll can wrap
     seamlessly instead of dragging an empty tail behind it. */
  background-image: repeating-linear-gradient(
    to bottom,
    var(--page-ink) 0 1px,
    transparent 1px 12px
  );
  background-position: right 0;
  background-size: 9px 12px;
  background-repeat: repeat-y;
}

.ruler__label {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) rotate(180deg);
  writing-mode: vertical-rl;
  font-size: clamp(0.5rem, 0.62vw, 0.64rem);
  letter-spacing: 0.28em;
  background: var(--page-bg);
  padding: 0.6rem 0;
}

/* ---------- left column ---------- */

.col {
  container-type: inline-size;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  /* Every block is a band; the hairlines between them do the dividing. */
  border-right: 1px solid var(--page-ink);
  overflow: hidden;
}

.col > * {
  flex: 0 0 auto;
}

/* ---------- name + statement ---------- */

/* Takes the column's slack; the type sits at the top, under the ticker. */
.col__center {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(0.6rem, 2.5vh, 1.6rem);
  padding: 2vh clamp(0.85rem, 2vw, 1.6rem) 2.5vh;
}

.col__center .name {
  border-bottom: 0;
  padding: 0;
}

.col__center .statement li {
  border-bottom: 0;
  padding: 0;
}

/* ---------- name ---------- */

.name {
  margin: 0;
  padding: clamp(0.4rem, 1.6vh, 1.1rem) clamp(0.85rem, 2vw, 1.6rem)
    clamp(0.6rem, 2vh, 1.3rem);
  display: flex;
  flex-direction: column;
  line-height: 0.92;
  /* Sized to the column (.col is the container) so CLAYTON spans it; the vh
     cap keeps short windows from overflowing. */
  font-size: min(23.5cqi, 24vh);
  font-weight: 800;
  letter-spacing: -0.055em;
  color: var(--page-ink-strong);
  border-bottom: 1px solid var(--page-ink);
}

/* ---------- statement ---------- */

.statement {
  list-style: none;
  margin: 0;
  padding: 0;
}

.statement li {
  display: flex;
  align-items: center;
  gap: clamp(0.5rem, 1.2vw, 0.9rem);
  padding: clamp(0.28rem, 1.1vh, 0.7rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
}

.statement__index {
  flex: none;
  font-size: clamp(0.5rem, min(0.7vw, 1.2vh), 0.7rem);
  letter-spacing: 0.1em;
}

/* The short dash that ties the index to its line. */
.statement__rule {
  flex: none;
  width: clamp(0.9rem, 2.5vw, 2.5rem);
  height: 1px;
  background: var(--page-ink);
}

.statement__text {
  font-size: min(7cqi, 7.2vh);
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1.15;
  white-space: nowrap;
}

/* ---------- last played ---------- */

/* Runs the full width of the column and stands on the page frame. */
.music {
  flex: 1 1 0;
  min-height: 0;
  align-self: stretch;
  margin: 0 calc(-1 * clamp(0.85rem, 2vw, 1.6rem));
}

.col__center:has(.music) {
  padding-bottom: 0;
}

/* ---------- the cat ---------- */

.art {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  pointer-events: none;
}

.art :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.art__fn {
  margin-left: 0.1em;
  padding: 0.3em 0.35em;  /* a bigger target than the glyph */
  vertical-align: super;
  font-size: 0.85em;
  color: inherit;
  text-decoration: none;
  pointer-events: auto;   /* the art column ignores the pointer; this doesn't */
}

.art__fn:hover,
.art__fn:focus-visible {
  background: var(--page-ink);
  color: var(--page-bg);
}

.art__caption {
  position: absolute;
  left: 0.9rem;
  bottom: 0.7rem;
  font-size: clamp(0.45rem, 0.6vw, 0.62rem);
  letter-spacing: 0.2em;
}

/* where the music player goes on phones */
.foot {
  display: none;
}

/* ---------- narrow ---------- */

@media (max-width: 900px) {
  .hero {
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr);
  }

  .ruler {
    display: none;
  }

  .statement__text {
    white-space: normal;
  }

  .art__caption {
    display: none;
  }
}

/* ---------- phones: stacked, the cat fills the rest of the screen ---------- */

@media (max-width: 700px) {
  .hero {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
  }

  .col {
    border-right: 0;
    border-bottom: 1px solid var(--page-ink);
  }

  .col__center {
    flex: 0 0 auto;
    gap: 0.7rem;
    padding: 1.4rem 1rem 1.2rem;
  }

  .foot {
    display: block;
    position: relative;   /* over the art */
  }

  /* only the card takes up room; the record and tab overlap the cat's space */
  .music {
    height: 8rem;
    margin: -3.4rem 0 0;
  }

  .name {
    font-size: clamp(2.6rem, 14vw, 4.2rem);
  }

  .statement__text {
    font-size: clamp(1rem, 5vw, 1.3rem);
  }
}
</style>
