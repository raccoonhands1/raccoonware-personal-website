<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import RiveCanvas from '../rive/RiveCanvas.vue'

// The scroll transition into the dark page.
//
// `transition_bolt` › `in` strikes a bolt across until it covers the screen
// (full cover by frame 50 of 60). It isn't played: its time is set from how
// far you've scrolled out of the hero, so it runs forward and backward with
// your scrolling. The bolt is drawn in the page red and composited with
// `mix-blend-mode: difference`, so wherever it reaches, the page underneath
// shows inverted — red over red is black, red over black is red — and the
// dark page spreads with the strike. At full cover the real dark theme
// (`.landing.is-dark`) takes over and the overlay steps aside; scrolling
// back up reverses it. No state machine runs here — its idle state would overwrite
// the scrubbed frames every tick.
const props = withDefaults(defineProps<{
  src?: string
  artboard?: string
  animation?: string
  /** Scroll, as a fraction of the viewport, where the strike starts... */
  start?: number
  /** ...and how much further scroll it takes to fully cover the screen. */
  span?: number
  /** Animation time (s) at which the bolt fully covers the screen. */
  coverAt?: number
}>(), {
  src: '/cat-follow-mouse.riv',
  artboard: 'transition_bolt',
  animation: 'in',
  start: 0.25,
  span: 0.55,
  coverAt: 0.85,
})

const root = ref<HTMLDivElement | null>(null)
const art = ref<InstanceType<typeof RiveCanvas> | null>(null)
const missing = ref(false)
const showing = ref(false)

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
let queued = false

function setDark(dark: boolean) {
  root.value?.closest('.landing')?.classList.toggle('is-dark', dark)
}

function update() {
  queued = false
  const vh = window.innerHeight
  const p = Math.min(Math.max((window.scrollY - props.start * vh) / (props.span * vh), 0), 1)
  if (reduced) {
    // No strike: just switch theme at the same point.
    setDark(p >= 1)
    return
  }
  art.value?.scrub(props.animation, p * props.coverAt)
  // Visible only while the bolt is mid-strike; once it covers the screen,
  // the page itself is dark and the overlay can go.
  showing.value = p > 0 && p < 1
  setDark(p >= 1)
}

function onScroll() {
  if (queued) return
  queued = true
  requestAnimationFrame(update)
}

function onMissing() {
  missing.value = true
  console.warn(`[transition] ${props.src} / artboard "${props.artboard}" did not load.`)
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  update()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  setDark(false)
})
</script>

<template>
  <!-- Spans the viewport above every section; never intercepts clicks. -->
  <div
    ref="root"
    class="overlay"
    :class="{ 'overlay--on': showing, 'overlay--missing': missing || reduced }"
  >
    <RiveCanvas
      v-if="!reduced"
      ref="art"
      :src="src"
      :artboard="artboard"
      :animations="animation"
      :autoplay="false"
      fit="Cover"
      alignment="Center"
      :auto-bind="false"
      @load="update"
      @error="onMissing"
    />
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  pointer-events: none;
  visibility: hidden;
  /* The red bolt inverts what's under it (see above). */
  mix-blend-mode: difference;
}

.overlay--on {
  visibility: visible;
}

/* No file — take up no space and paint nothing. */
.overlay--missing {
  display: none;
}
</style>
