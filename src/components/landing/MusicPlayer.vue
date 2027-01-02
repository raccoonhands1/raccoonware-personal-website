<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { isSample, previewFor, recentTracks, sameTrack, type Track } from '../../music/recent'
import { Turntable } from '../../music/turntable'

// Last played song. A black deck with a record hanging over its top edge;
// pressing play spins it and draws a progress bar out of its side. The record
// can be dragged: the song follows the hand, backwards too.
// Layout after the "Media Player" Rive community file, redrawn here
// because the title changes at runtime.

const emit = defineEmits<{ empty: [] }>()

const tracks = ref<Track[]>([])
const at = ref(0)
const track = computed<Track | undefined>(() => tracks.value[at.value])

const table = new Turntable()
const held = ref(false)               // a hand on the record
const playing = ref(false)
const preview = ref<string | null>()  // undefined while looking it up

const now = ref(Date.now())
const label = computed(() => {
  if (!isSample && track.value?.at === null) return 'LISTENING NOW'
  return at.value === 0 ? 'LAST LISTENED' : 'LISTENED'
})
const ago = computed(() => {
  const t = track.value?.at
  if (!t) return ''
  const min = Math.max(0, Math.floor((now.value - t) / 60000))
  return min < 1 ? 'JUST NOW'
    : min < 60 ? `${min}M AGO`
    : min < 1440 ? `${Math.floor(min / 60)}H AGO`
    : `${Math.floor(min / 1440)}D AGO`
})

// Look the clip up as soon as a track is showing, not on click: browsers only
// allow sound straight from the click itself.
watch(track, async (t, old) => {
  if (sameTrack(t, old)) return
  const wasPlaying = playing.value
  stop()
  wake()
  preview.value = undefined
  if (!t) return
  const url = await previewFor(t)
  if (track.value !== t && !sameTrack(track.value, t)) return   // moved on meanwhile
  preview.value = url
  if (url && wasPlaying) start()
})

function start() {
  const url = preview.value
  if (!url) return
  playing.value = true
  table.run(true)
  table.load(url).catch((err) => {
    console.warn('[music]', err)
    if (preview.value === url) pause()
  })
}

function pause() {
  playing.value = false
  table.run(false)
}

function stop() {
  pause()
  table.clear()
}

function toggle() {
  if (playing.value) pause()
  else start()
}

// Space plays and pauses, unless it already means something where the focus is.
// Scrolled away with nothing playing, it goes back to scrolling the page.
function onKey(e: KeyboardEvent) {
  if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented) return
  if ((e.target as Element | null)?.closest?.('a, button, input, textarea, select, summary, [contenteditable]')) return
  const box = deck.value?.getBoundingClientRect()
  const inView = !!box && box.bottom > 0 && box.top < window.innerHeight
  if (preview.value === null || !(playing.value || inView)) return
  e.preventDefault()             // also while the clip is still being looked up
  if (!e.repeat) toggle()
}

const keys = computed(() => [
  { id: 'prev', label: 'Previous track', icon: 'M12 5v14L2 12ZM22 5v14L12 12Z', off: false, title: undefined, press: () => step(-1) },
  {
    id: 'play',
    label: playing.value ? 'Pause preview' : 'Play preview',
    icon: playing.value ? 'M5 3h5v18H5ZM14 3h5v18h-5Z' : 'M5 2v20l16-10Z',
    off: !preview.value,
    title: preview.value === null ? 'No preview for this one' : undefined,
    press: toggle,
  },
  { id: 'next', label: 'Next track', icon: 'M2 5v14l10-7ZM12 5v14l10-7Z', off: false, title: undefined, press: () => step(1) },
])

/** The key under a finger or held mouse button. Tracked here because touch
 *  browsers don't agree on when :active applies. */
const pressed = ref('')

/** A mouse click leaves the button focused, and space would press it again. */
function unfocus(e: MouseEvent) {
  if (e.detail) (e.currentTarget as HTMLElement).blur()
}

/** Someone's reaching for it: have the clip ready. */
function warm() {
  if (preview.value) table.prefetch(preview.value).catch(() => {})
}

function step(by: number) {
  const n = tracks.value.length
  if (!n) return
  at.value = (at.value + by + n) % n
  flick(by)
}

table.onended = () => (playing.value = false)

// ---------- motion ----------
// Everything runs on springs, so a click mid-move carries its momentum over
// rather than restarting a curve. The loop sleeps once it's all at rest.
const deck = ref<HTMLElement | null>(null)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const TURN = 200           // degrees per second: 33 1/3 rpm
const BRAKE = 9            // how hard it slows: stopped in about a third of a second
const rise = { x: 0, v: 0 }     // the record: 0 at rest, 1 up
const spin = { x: 0, v: 0 }     // degrees
const melt = { x: 0, v: 0 }     // the tab: 0 on the card, 1 gone into the bar
const tab = ref<HTMLElement | null>(null)
const line = ref<HTMLElement | null>(null)
let shown = 0                   // 0..1, how much bar is drawn
let raf = 0
let last = 0

function spring(s: { x: number; v: number }, to: number, k: number, c: number, dt: number) {
  s.v += (k * (to - s.x) - c * s.v) * dt
  s.x += s.v * dt
}

function tick(t: number) {
  // small fixed steps: stable whatever the frame rate
  let left = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60)
  last = t
  const on = playing.value || held.value
  const heard = table.duration ? table.at / table.duration : 0
  const started = on || heard > 0.002      // the tab only stands at 0%
  if (reduced) {
    rise.x = on ? 1 : 0
    melt.x = started ? 1 : 0
    shown = heard
  }
  while (left > 0) {
    const dt = Math.min(left, 1 / 240)
    left -= dt
    spring(rise, on ? 1 : 0, 130, 17, dt)
    spring(melt, started ? 1 : 0, 60, 15.5, dt)
    // follows the song exactly, but draws back smoothly when it starts over
    shown = !held.value && shown - heard > 0.02 ? shown + (heard - shown) * 12 * dt : heard
    if (held.value) {
      const was = spin.x
      spin.x += (hand - spin.x) * Math.min(1, (travel > 2 ? 220 : CATCH) * dt)
      spin.v += ((spin.x - was) / dt - spin.v) * Math.min(1, 40 * dt)   // kept for the throw
    } else if (on) {
      // eases up to speed over the same beat as the rise, then turns steadily
      spin.v += (TURN - spin.v) * 6 * dt
      spin.x += spin.v * dt
    } else {
      spin.v -= spin.v * BRAKE * dt    // eases out fast, stays where it stops
      spin.x += spin.v * dt
    }
  }
  paint()
  const moving = Math.abs(rise.v) > 0.01 || Math.abs(rise.x) > 0.002
    || Math.abs(melt.v) > 0.01 || Math.abs(melt.x - (started ? 1 : 0)) > 0.002
    || Math.abs(shown - heard) > 0.002
    || Math.abs(spin.v) > 0.5
  if (on || moving) raf = requestAnimationFrame(tick)
  else {
    raf = 0
    rise.x = rise.v = melt.v = spin.v = 0
    melt.x = started ? 1 : 0
    paint()
  }
}

function wake() {
  if (raf) return
  last = 0
  raf = requestAnimationFrame(tick)
}

function paint() {
  const el = deck.value
  if (!el) return
  el.style.setProperty('--rise', rise.x.toFixed(4))
  el.style.setProperty('--turn', `${reduced ? 0 : spin.x.toFixed(2)}deg`)
  el.style.setProperty('--heard', shown.toFixed(4))
  paintTab(shown)
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** 0..1 between two points of the move, eased at both ends */
function part(x: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

// One continuous change of shape. The fillets tuck in while it still stands on
// the card; its foot then rounds off as it lifts clear, leaving a capsule the
// bar's thickness; the front runs to the bar's tip and the back catches up.
// At either end the stylesheet places it, so it's measured afresh for each move
// and a resize in between does no harm.
let home: { left: number; top: number; width: number; height: number; r: number } | null = null
function paintTab(heard: number) {
  const el = tab.value, bar = line.value
  if (!el || !bar) return
  const words = el.firstElementChild as HTMLElement
  const m = melt.x
  const gone = m > 0.96
  if (gone || m <= 0.002) {
    if (home || gone !== (el.style.visibility === 'hidden')) {
      home = null
      el.removeAttribute('style')
      words.removeAttribute('style')
      if (gone) el.style.visibility = 'hidden'
    }
    return
  }
  // rects, not offsets: those round to whole pixels and the two wouldn't line up
  const box = (n: Element) => {
    const d = deck.value!.getBoundingClientRect(), q = n.getBoundingClientRect()
    return { left: q.left - d.left, top: q.top - d.top, width: q.width, height: q.height }
  }
  home ??= { ...box(el), r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 }
  const track = box(bar)
  const tuck = part(m, 0, 0.24)
  const lift = part(m, 0.18, 0.46)
  const top = mix(home.top, track.top, part(m, 0.04, 0.46))
  const foot = mix(home.top + home.height, track.top + track.height, lift)
  // aims a little inside the bar, so its round end never meets the tip as a notch
  const tip = track.left + track.width * heard - track.height
  const left = mix(home.left, tip, part(m, 0.2, 0.82))
  const right = mix(home.left + home.width, tip, part(m, 0.42, 0.96))
  const round = (foot - top) / 2
  const head = mix(home.r, round, lift)
  Object.assign(el.style, {
    visibility: 'visible',
    left: `${left}px`,
    right: 'auto',
    bottom: 'auto',
    top: `${top}px`,
    width: `${right - left}px`,
    height: `${foot - top}px`,
    borderRadius: `${head}px ${head}px ${round * lift}px ${round * lift}px`,
  })
  el.style.setProperty('--join', String(1 - tuck))
  words.style.opacity = String(1 - part(m, 0, 0.18))
}

/** Changing track gives the record a shove that way. */
function flick(by: number) {
  if (reduced) return
  spin.v += by * (playing.value ? 500 : 2200)
  wake()
}

// ---------- scratching ----------
let hand = 0         // degrees the hand has turned the record to
let grip = 0         // pointer's angle round the spindle at the last move
let groove = 0       // seconds into the clip under the needle
let travel = 0       // degrees moved in all, to tell a tap from a drag
let touching = false  // finger down; it only counts as `held` once it's no tap
let catching = 0
const CATCH = 25     // a hand landing on a moving record eases it still

function angleOf(e: PointerEvent) {
  const box = (e.currentTarget as Element).getBoundingClientRect()
  return (Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) * 180) / Math.PI
}

function onGrab(e: PointerEvent) {
  if (touching || (e.pointerType === 'mouse' && e.button !== 0)) return
  // No preventDefault: it would also cancel the mouse events the custom cursor
  // moves on, leaving it frozen while the record turned. Capturing the pointer
  // lets the hand wander off the record and keep turning it.
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  touching = true
  grip = angleOf(e)
  travel = 0
  catching = window.setTimeout(grab, 140)
  if (preview.value) table.load(preview.value).catch((err) => console.warn('[music]', err))
  wake()
}

/** The hand takes over from the motor. */
function grab() {
  window.clearTimeout(catching)
  if (held.value) return
  held.value = true
  hand = spin.x + spin.v / CATCH    // where it would glide to
  groove = table.at
  table.hold(groove)
  wake()
}

function onDrag(e: PointerEvent) {
  if (!touching) return
  const now = angleOf(e)
  const by = ((now - grip + 540) % 360) - 180   // the short way round
  grip = now
  travel += Math.abs(by)
  if (!held.value && travel < 2) return
  grab()
  hand += by
  groove = Math.min(Math.max(groove + by / TURN, 0), table.duration || Infinity)
  table.hold(groove)
}

function onLetGo(e: PointerEvent) {
  if (!touching) return
  touching = false
  window.clearTimeout(catching)
  if (held.value) {
    held.value = false
    table.release()
  } else if (e.type === 'pointerup') toggle()   // just a tap
}

watch(playing, () => {
  wake()
})

async function refresh() {
  now.value = Date.now()
  // leave the list alone while someone is using it
  if (document.hidden || playing.value || held.value || at.value !== 0) return
  try {
    const next = await recentTracks()
    if (!playing.value && !held.value && at.value === 0) tracks.value = next
  } catch (err) {
    console.warn('[music]', err)
  }
  if (!tracks.value.length) emit('empty')
}

let poll = 0
onMounted(() => {
  refresh()
  window.addEventListener('keydown', onKey)
  if (!isSample) poll = window.setInterval(refresh, 60_000)
})
onBeforeUnmount(() => {
  window.clearInterval(poll)
  window.removeEventListener('keydown', onKey)
  window.clearTimeout(catching)
  cancelAnimationFrame(raf)
  table.close()
})
</script>

<template>
  <section class="player" aria-label="Last played song">
    <div v-if="track" ref="deck" class="deck" @pointerenter="warm">
      <!-- progress: drawn out of the record's side as the song plays -->
      <span ref="line" class="line" aria-hidden="true"><i /></span>

      <!-- a tab on the card's edge while the song is at 0%; on play it melts
           into the progress bar -->
      <p ref="tab" class="tab"><span><b>{{ label }}</b> {{ ago }}</span></p>

      <div class="card">
        <a :key="track.artist + track.title" class="song" :href="track.url" target="_blank" rel="noopener">
          <strong>{{ track.title }}</strong>
          <span>{{ track.artist }}</span>
        </a>

        <div class="keys">
          <button
            v-for="k in keys"
            :key="k.id"
            type="button"
            :disabled="k.off"
            :aria-label="k.label"
            :title="k.title"
            :class="{ down: pressed === k.id }"
            @pointerdown="pressed = k.id"
            @pointerup="pressed = ''"
            @pointercancel="pressed = ''"
            @pointerleave="pressed = ''"
            @click="k.press(), unfocus($event)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="k.icon" /></svg>
          </button>
        </div>
      </div>

      <!-- pointer-only extra: the keys do the same job for keyboards. The
           button role is what the custom cursor reacts to. -->
      <div
        class="disc"
        role="button"
        aria-hidden="true"
        @pointerdown="onGrab"
        @pointermove="onDrag"
        @pointerup="onLetGo"
        @pointercancel="onLetGo"
      >
      <svg viewBox="0 0 100 100">
        <circle class="disc__ink" cx="50" cy="50" r="50" />
        <g class="disc__spin">
          <circle class="disc__field" cx="50" cy="50" r="45" />
          <circle class="disc__groove" cx="50" cy="50" r="41.5" />
          <circle class="disc__groove" cx="50" cy="50" r="38" />
          <!-- the site's cat mark (32 x 32) -->
          <path
            class="disc__ink"
            transform="translate(18 16) scale(2)"
            fill-rule="evenodd"
            d="M3.2 4.6 C6.6 5.4 9.2 7.2 11 9.4 C14.2 8.8 17.8 8.8 21 9.4 C22.8 7.2 25.4 5.4 28.8 4.6 C29.4 9 29.4 14.5 29.2 19.4 C28.9 25.4 23.4 29.3 16 29.3 C8.6 29.3 3.1 25.4 2.8 19.4 C2.6 14.5 2.6 9 3.2 4.6 Z M6.3 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z M17.9 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z"
          />
        </g>
      </svg>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* A size container, so the deck scales to whatever height the name leaves. */
.player {
  container-type: size;
  position: relative;
  overflow: hidden;
}

.deck {
  --card: min(56cqh, 17cqw);          /* everything scales from this */
  --disc: calc(var(--card) * 1.3);
  --pad: calc(var(--card) * 0.2);
  position: absolute;
  inset: auto 0 0;
  height: var(--card);
}

/* ---------- card ---------- */

.card {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  gap: var(--pad);
  padding: 0 var(--pad) 0 calc(var(--pad) * 2 + var(--disc));
  background: var(--page-ink);
  color: var(--page-bg);
}

.song {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25em;
  font-size: max(0.66rem, calc(var(--card) * 0.15));
  line-height: 1.2;
  color: inherit;
}

.song > * {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* a new title snaps in from the side, the artist just behind it */
.song > * {
  animation: song-in 420ms cubic-bezier(0.2, 1.5, 0.4, 1) both;
}

.song > span {
  animation-delay: 60ms;
}

@keyframes song-in {
  from { transform: translateX(1.4em); opacity: 0; }
}

.song strong {
  font-size: 1.55em;
  font-weight: 800;
  letter-spacing: -0.045em;
}

.song:focus-visible strong {
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

@media (hover: hover) {
  .song:hover strong {
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

.keys {
  flex: none;
  display: flex;
  align-self: stretch;
  margin-block: calc(var(--card) * 0.16);   /* keeps the hover fill off the tab */
}

.keys button {
  display: grid;
  place-items: center;
  width: calc(var(--card) * 0.52);
  min-width: 2rem;
  padding: 0;
  border: 0;
  -webkit-tap-highlight-color: transparent;
  border-radius: calc(var(--card) * 0.028);   /* as the progress bar's tip */
  color: inherit;
}

.keys svg {
  width: max(1rem, calc(var(--card) * 0.26));
  fill: currentColor;
  transition: transform 320ms cubic-bezier(0.3, 2.2, 0.5, 1);
}

.keys button.down:not(:disabled) svg {
  transform: scale(0.72);
  transition-duration: 60ms;
}

.keys button.down:not(:disabled),
.keys button:focus-visible {
  background: var(--page-bg);
  color: var(--page-ink);
}

/* mouse only: touch screens leave :hover stuck on after the finger lifts */
@media (hover: hover) {
  .keys button:hover:not(:disabled) {
    background: var(--page-bg);
    color: var(--page-ink);
  }
}

.keys button:disabled {
  opacity: 0.35;
}

.song:focus-visible,
.keys button:focus-visible {
  outline: none;
}

/* ---------- last listened ---------- */

/* Grows out of the card's top edge: round shoulders, and a concave fillet
   either side where it meets the card. paintTab() moves it. */
.tab {
  --r: calc(var(--card) * 0.09);
  position: absolute;
  right: var(--pad);
  bottom: calc(var(--card) - 1px);
  height: calc(var(--card) * 0.24);
  margin: 0;
  border-radius: var(--r) var(--r) 0 0;
  background: var(--page-ink);
  color: var(--page-bg);
  font-size: max(0.56rem, calc(var(--card) * 0.105));
  letter-spacing: 0.1em;
  white-space: nowrap;
}

.tab span {
  display: flex;
  align-items: flex-end;
  line-height: 1;
  gap: 0.7em;
  height: 100%;
  padding: 0 1.1em calc(var(--card) * 0.045);   /* little: the card carries on below */
  box-sizing: border-box;
  overflow: hidden;
}

.tab::before,
.tab::after {
  content: '';
  position: absolute;
  bottom: 1px;
  transform: scale(var(--join, 1));
  width: calc(var(--r) + 1px);   /* laps 1px under the tab, or a seam shows */
  height: var(--r);
}

.tab::before {
  right: calc(100% - 1px);
  transform-origin: 100% 100%;
  background: radial-gradient(circle at 0 0, transparent calc(var(--r) - 0.5px), var(--page-ink) var(--r));
}

.tab::after {
  left: calc(100% - 1px);
  transform-origin: 0 100%;
  background: radial-gradient(circle at 100% 0, transparent calc(var(--r) - 0.5px), var(--page-ink) var(--r));
}

/* ---------- progress ---------- */

/* Just clear of the card. Starts under the record's black rim, so the two read
   as one shape, and stays put while the record rises. */
.line {
  position: absolute;
  left: calc(var(--pad) + var(--disc) / 2 + var(--card) * 0.5);
  right: var(--pad);
  bottom: calc(var(--card) * 1.045);
  height: max(6px, calc(var(--card) * 0.1));
}

.line i {
  display: block;
  height: 100%;
  background: var(--page-ink);
  /* width, not scaleX: a scaled tip would distort its corners */
  width: calc(var(--heard, 0) * 100%);
  border-radius: 0 calc(var(--card) * 0.028) calc(var(--card) * 0.028) 0;
}

/* ---------- record ---------- */

.disc {
  position: absolute;
  left: var(--pad);
  bottom: calc(var(--card) * 0.1);
  width: var(--disc);
  height: var(--disc);
  border-radius: 50%;
  touch-action: none;      /* a drag here turns the record, not the page */
  user-select: none;
  transform: translateY(calc(var(--rise, 0) * var(--card) * -0.14));
}

.disc svg {
  display: block;
  width: 100%;
  height: 100%;
}

.disc__ink { fill: var(--page-ink); }
.disc__field { fill: var(--page-bg); }
.disc__groove { fill: none; stroke: var(--page-ink); stroke-width: 0.8; }

.disc__spin {
  transform-origin: 50px 50px;
  transform: rotate(var(--turn, 0deg));
}

@media (max-width: 700px) {
  .deck {
    --card: 4.6rem;
    --pad: calc(var(--card) * 0.14);   /* tighter, so the title gets the room */
  }

  .keys button {
    width: 2.15rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .song > *,
  .keys svg { animation: none; transition: none; }
}
</style>
