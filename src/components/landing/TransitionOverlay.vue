<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import RiveCanvas from '../rive/RiveCanvas.vue'

const props = withDefaults(defineProps<{
  /** File holding the transition artboard. */
  src?: string
  /** Artboard holding the bolt — a second artboard in the same file. */
  artboard?: string
  /** Named up front so Rive starts it, rather than a linear animation. */
  stateMachine?: string
  enterTrigger?: string
  leaveTrigger?: string
  /** Scroll distance, in px, that sets the wipe off. */
  offset?: number
  /**
   * Optional view-model Number the state machine scrubs a timeline with.
   * Leave unset to use the in/out triggers instead of scroll-linked scrubbing.
   */
  progressProperty?: string
  /** Scroll distance, in px, mapped onto the full progress range. */
  range?: number
  /** Value written at 100% — Rive number inputs are usually 0-100. */
  scale?: number
}>(), {
  src: '/cat-follow-mouse.riv',
  artboard: 'transition_bolt',
  stateMachine: 'State Machine 1',
  enterTrigger: 'in',
  leaveTrigger: 'out',
  offset: 60,
  range: 600,
  scale: 100,
})

const art = ref<InstanceType<typeof RiveCanvas> | null>(null)
const missing = ref(false)
let past = false

function scrollTop(event?: Event): number {
  const target = event?.target
  if (target && target !== document && target !== window) {
    return (target as HTMLElement).scrollTop
  }
  return window.scrollY || document.documentElement.scrollTop
}

let queued = false

function onScroll(event?: Event) {
  const top = scrollTop(event)

  // Scroll-linked scrubbing, if a number property was named.
  if (props.progressProperty && !queued) {
    queued = true
    requestAnimationFrame(() => {
      queued = false
      const p = Math.min(Math.max(top / props.range, 0), 1)
      art.value?.setNumber(props.progressProperty!, p * props.scale)
    })
  }

  const beyond = top > props.offset
  if (beyond === past) return
  past = beyond
  art.value?.fire(beyond ? props.enterTrigger : props.leaveTrigger)
}

function onMissing() {
  missing.value = true
  console.warn(
    `[transition] ${props.src} / artboard "${props.artboard}" did not load. ` +
    `Verify the export with: bun scripts/riv-info.mjs public${props.src} ${props.artboard}`,
  )
}

onMounted(() => {
  // Capture phase, because scroll events do not bubble — this catches the
  // document scrolling *and* any inner element that ends up scrolling.
  window.addEventListener('scroll', onScroll, { capture: true, passive: true })
  onScroll()
})

onBeforeUnmount(() =>
  window.removeEventListener('scroll', onScroll, { capture: true }),
)
</script>

<template>
  <!-- Spans the viewport above every section; never intercepts clicks. -->
  <div class="overlay" :class="{ 'overlay--missing': missing }">
    <RiveCanvas
      ref="art"
      :src="src"
      :artboard="artboard"
      :state-machine="stateMachine"
      fit="Cover"
      alignment="Center"
      auto-bind
      view-model="ViewmodelTransition"
      debug-bindings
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
