<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import RiveCanvas from '../rive/RiveCanvas.vue'

// The bolt wipe that plays once when you scroll down out of the hero.
//
// In the .riv, `transition_bolt` › State Machine 1 starts in an empty `idle`
// state, so nothing shows on load. Its view-model triggers drive the rest:
//   in  — the bolt strikes across until it covers the screen
//   out — the same animation reversed, clearing the screen again
// So a strike is `in`, then `out` once the cover is complete. The screen is
// never left covered.
const props = withDefaults(defineProps<{
  /** File holding the transition artboard. */
  src?: string
  /** Artboard holding the bolt — a second artboard in the same file. */
  artboard?: string
  stateMachine?: string
  enterTrigger?: string
  leaveTrigger?: string
  /** How far down the hero (fraction of the viewport) the strike fires. */
  threshold?: number
  /** Re-arm once the page is back within this many px of the top. */
  rearmAt?: number
  /** Time from `in` to full cover, then into `out` (frame 50 of 60 at 60fps). */
  coverMs?: number
}>(), {
  src: '/cat-follow-mouse.riv',
  artboard: 'transition_bolt',
  stateMachine: 'State Machine 1',
  enterTrigger: 'in',
  leaveTrigger: 'out',
  threshold: 0.35,
  rearmAt: 40,
  coverMs: 850,
})

const art = ref<InstanceType<typeof RiveCanvas> | null>(null)
const missing = ref(false)

let armed = true
let timer = 0
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function scrollTop(): number {
  return window.scrollY || document.documentElement.scrollTop
}

function strike() {
  if (!art.value?.fire(props.enterTrigger)) return false
  window.clearTimeout(timer)
  timer = window.setTimeout(() => art.value?.fire(props.leaveTrigger), props.coverMs)
  return true
}

function onScroll() {
  const top = scrollTop()
  if (top <= props.rearmAt) {
    // Back at the top: get ready for the next strike, without playing one.
    armed = true
    return
  }
  if (armed && top > window.innerHeight * props.threshold) {
    // Only disarm if the trigger actually landed (the .riv may still be
    // loading); otherwise the next scroll event tries again.
    if (strike()) armed = false
  }
}

function onMissing() {
  missing.value = true
  console.warn(
    `[transition] ${props.src} / artboard "${props.artboard}" did not load. ` +
    `Verify the export with: bun scripts/riv-info.mjs public${props.src} ${props.artboard}`,
  )
}

onMounted(() => {
  if (reduced) return
  // Reloaded part-way down the page: don't strike until it's been back to
  // the top once.
  armed = scrollTop() <= props.rearmAt
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.clearTimeout(timer)
})
</script>

<template>
  <!-- Spans the viewport above every section; never intercepts clicks. -->
  <div v-if="!reduced" class="overlay" :class="{ 'overlay--missing': missing }">
    <RiveCanvas
      ref="art"
      :src="src"
      :artboard="artboard"
      :state-machine="stateMachine"
      fit="Cover"
      alignment="Center"
      auto-bind
      view-model="ViewmodelTransition"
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
}

/* No file yet — take up no space and paint nothing. */
.overlay--missing {
  display: none;
}
</style>
