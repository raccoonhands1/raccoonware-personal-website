<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{
  /** Rendered height of the arrow, in CSS pixels. */
  size?: number
  /**
   * Where the real pointer sits inside the viewBox, in 0–1. Defaults to the
   * arrow's top-left vertex, which is the point you actually click with.
   */
  hotspot?: [number, number]
  fill?: string
  stroke?: string
}>(), {
  size: 34,
  hotspot: () => [0.1617, 0.1],
  // The cursor is the one place that uses pure white/black rather than the
  // brand off-tones — traced straight from the original Rive artwork.
  fill: 'var(--color-pure-white)',
  stroke: 'var(--color-pure-black)',
})

// viewBox is 133 x 165, so the arrow is slightly narrower than it is tall.
const RATIO = 133 / 165

const root = ref<HTMLDivElement | null>(null)
const visible = ref(false)
const pressed = ref(false)
const hot = ref(false)

let frame = 0
let x = 0
let y = 0
let queued = false

// Anything that should make the arrow perk up when hovered.
const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, summary'

function render() {
  queued = false
  const el = root.value
  if (!el) return
  // Positioned purely with a transform so this never triggers layout.
  const w = props.size * RATIO
  el.style.transform = `translate3d(${x - props.hotspot[0] * w}px, ${
    y - props.hotspot[1] * props.size
  }px, 0)`
}

function onMove(event: MouseEvent) {
  x = event.clientX
  y = event.clientY

  if (!visible.value) {
    visible.value = true
    render()
  }

  hot.value = !!(event.target as Element | null)?.closest?.(INTERACTIVE)

  if (!queued) {
    queued = true
    frame = requestAnimationFrame(render)
  }
}

function onLeave() {
  visible.value = false
}

function onEnter() {
  visible.value = true
}

function setPressed(value: boolean) {
  return () => (pressed.value = value)
}

const down = setPressed(true)
const up = setPressed(false)

onMounted(() => {
  // Coarse pointers have no cursor to replace — leave touch devices alone.
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

  window.addEventListener('mousemove', onMove, { passive: true })
  window.addEventListener('mousedown', down)
  window.addEventListener('mouseup', up)
  // On the root element: `document` never fires mouseleave/mouseenter, so
  // the arrow used to stay stuck at the window edge after the pointer left.
  document.documentElement.addEventListener('mouseleave', onLeave)
  document.documentElement.addEventListener('mouseenter', onEnter)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mousedown', down)
  window.removeEventListener('mouseup', up)
  document.documentElement.removeEventListener('mouseleave', onLeave)
  document.documentElement.removeEventListener('mouseenter', onEnter)
})
</script>

<template>
  <div
    ref="root"
    class="cursor"
    :class="{ 'cursor--on': visible, 'cursor--down': pressed, 'cursor--hot': hot }"
    :style="{ '--cursor-fill': fill, '--cursor-stroke': stroke }"
    aria-hidden="true"
  >
    <svg
      class="cursor__art"
      :width="size * RATIO"
      :height="size"
      viewBox="-4 -4 133 165"
      fill="none"
    >
      <!--
        Traced from the original Rive artwork: a straight top edge down to a
        rounded apex, then a CONCAVE sweep back to the tail — not a triangle.
        Stroke is painted first so the fill sits on top of its inner half.
      -->
      <path
        d="M17.5 12.5
           L105 83
           C110 87.5 113.5 90.5 113 94.5
           C112.5 98.5 110.5 100.5 107 102
           C88 103 76 106 60 113
           L25 144
           C19 145.5 13.5 142 13 136
           L14 21
           C14 16 15.5 13 17.5 12.5
           Z"
        stroke-width="27"
        stroke-linejoin="round"
        stroke-linecap="round"
        paint-order="stroke"
      />
    </svg>
  </div>
</template>

<style scoped>
.cursor {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9999;
  pointer-events: none;
  opacity: 0;
  will-change: transform;
}

.cursor--on {
  opacity: 1;
}

/* Set as CSS rather than presentation attributes: var() is not reliably
   substituted inside fill="" / stroke="". */
.cursor__art path {
  fill: var(--cursor-fill);
  stroke: var(--cursor-stroke);
}

.cursor__art {
  display: block;
  transform-origin: 16% 10%;
  /* Hover and release spring back with a slight overshoot, so the arrow
     snaps rather than drifts into place. */
  transition: transform 150ms cubic-bezier(0.34, 1.7, 0.64, 1);
}

.cursor--hot .cursor__art {
  transform: scale(1.18);
}

/* The press lands almost at once: a click should feel immediate. */
.cursor--down .cursor__art {
  transform: scale(0.8);
  transition-duration: 55ms;
  transition-timing-function: ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .cursor__art {
    transition: none;
  }
}
</style>
