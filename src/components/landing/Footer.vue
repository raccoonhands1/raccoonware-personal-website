<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import RiveCanvas from '../rive/RiveCanvas.vue'
import { resume } from '../../data/resume'

const REST = [...'GO']
const HOVER = [...'CONTACT']

const cta = ref<HTMLAnchorElement | null>(null)
const dashRing = ref<HTMLSpanElement | null>(null)
const solidRing = ref<HTMLSpanElement | null>(null)
const restLabel = ref<HTMLSpanElement | null>(null)
const hoverLabel = ref<HTMLSpanElement | null>(null)

let tl: gsap.core.Timeline | null = null
let spin: gsap.core.Tween | null = null

onMounted(() => {
  if (!cta.value) return

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const restLetters = restLabel.value?.children ?? []
  const hoverLetters = hoverLabel.value?.children ?? []

  // The ring's turn is a tween of its own, so hover can just change its rate
  // rather than restart it — the motion never jumps.
  spin = gsap.to(dashRing.value, {
    rotate: 360,
    duration: 26,
    ease: 'none',
    repeat: -1,
  })
  if (reduced) spin.pause()

  tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
    // Everything starts together on one curve, so the whole thing reads as a
    // single gesture instead of separate effects.
    .to(cta.value, { scale: 1.62, duration: 0.5 }, 0)
    .to(solidRing.value, { scale: 1.14, opacity: 0.9, duration: 0.5 }, 0)
    .to(dashRing.value, { scale: 1.1, duration: 0.5 }, 0)
    .to(restLetters, {
      yPercent: -80,
      opacity: 0,
      rotate: -14,
      duration: 0.26,
      stagger: 0.04,
    }, 0)
    .fromTo(hoverLetters, {
      yPercent: 80,
      opacity: 0,
      rotate: 12,
    }, {
      yPercent: 0,
      opacity: 1,
      rotate: 0,
      duration: 0.38,
      stagger: 0.032,
    }, 0.12)

  if (reduced) tl.timeScale(1000)
})

onBeforeUnmount(() => {
  tl?.kill()
  spin?.kill()
  tl = null
  spin = null
})

function open() {
  tl?.play()
  if (spin) gsap.to(spin, { timeScale: 5, duration: 0.5, ease: 'power2.out' })
}

function close() {
  tl?.reverse()
  if (spin) gsap.to(spin, { timeScale: 1, duration: 0.8, ease: 'power2.out' })
}
</script>

<template>
  <footer class="footer">
    <div class="footer__art">
      <RiveCanvas
        src="/cat-follow-mouse.riv"
        artboard="footer"
        fit="Cover"
        alignment="Center"
      />

      <div class="footer__cta-wrap">
        <a
          ref="cta"
          class="cta"
          :href="`mailto:${resume.contact.email}`"
          aria-label="Contact me"
          @mouseenter="open"
          @mouseleave="close"
          @focus="open"
          @blur="close"
        >
          <span ref="dashRing" class="cta__ring cta__ring--dashed" aria-hidden="true" />
          <span ref="solidRing" class="cta__ring cta__ring--solid" aria-hidden="true" />

          <span ref="restLabel" class="cta__label cta__label--rest" aria-hidden="true">
            <span v-for="(c, i) in REST" :key="`r${i}`">{{ c }}</span>
          </span>

          <span ref="hoverLabel" class="cta__label cta__label--hover" aria-hidden="true">
            <span v-for="(c, i) in HOVER" :key="`h${i}`">{{ c }}</span>
          </span>
        </a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  border-top: 1px solid var(--page-ink);
}

.footer__art {
  position: relative;
  /* A full screen of its own, edge to edge inside the frame. */
  width: 100%;
  height: calc(100dvh - var(--frame-gutter) * 2);
}

.footer__art :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* The wrapper does the centring; the anchor inside is GSAP's to transform. */
.footer__cta-wrap {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 1;
}

.cta {
  position: relative;
  display: grid;
  place-items: center;
  width: clamp(4.5rem, 8.5vw, 6.5rem);
  aspect-ratio: 1;
  /* Red hairline hugging the disc — a black border would vanish into it. */
  border: 1px solid var(--page-bg);
  border-radius: 50%;
  /* Black disc, red type, over a dimmed red dot grid. */
  background-color: var(--page-ink);
  background-image: radial-gradient(
    color-mix(in srgb, var(--page-bg) 38%, transparent) 0.5px,
    transparent 0.6px
  );
  background-size: 4px 4px;
  color: var(--page-bg);
  font-weight: 800;
  line-height: 1;
  text-decoration: none;
}

/* ---------- rings ---------- */

.cta__ring {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

/* The ruler's tick motif, bent into a circle. */
.cta__ring--dashed {
  inset: -0.6rem;
  border: 1px dashed var(--page-ink);
}

.cta__ring--solid {
  inset: -0.25rem;
  border: 1px solid var(--page-ink);
  opacity: 0.45;
}

/* ---------- labels ---------- */

/* Both labels share one grid cell, so the swap needs no layout and no
   absolute positioning to keep in sync. */
.cta__label {
  grid-area: 1 / 1;
  display: flex;
  justify-content: center;
  /* Clip the letters' travel to the disc instead of letting them spill. */
  overflow: hidden;
  padding-block: 0.2em;
}

/* inline-block so each letter can take a transform of its own. */
.cta__label span {
  display: inline-block;
  will-change: transform;
}

.cta__label--rest {
  font-size: clamp(1.4rem, min(3.2vw, 4.6vh), 2.75rem);
  letter-spacing: 0.14em;
  text-indent: 0.14em;
}

.cta__label--hover {
  font-size: clamp(0.5rem, min(1vw, 1.5vh), 0.8rem);
  letter-spacing: 0.2em;
  text-indent: 0.2em;
}

.cta__label--hover span {
  opacity: 0;
}
</style>
