<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import RiveCanvas from '../rive/RiveCanvas.vue'
import { resume } from '../../data/resume'
import SocialIcon from '../layout/SocialIcon.vue'

// The closing band: the cat's tail (`footer` › `sway` in the .riv) full width,
// with the call to action on its red field, then the links and the rail.
const links = [
  { label: 'GitHub', icon: 'github', href: resume.social.github },
  { label: 'LinkedIn', icon: 'linkedin', href: resume.social.linkedin },
  { label: 'Instagram', icon: 'instagram', href: resume.social.instagram },
  { label: 'Twitter', icon: 'twitter', href: resume.social.twitter },
] as const

const year = new Date().getFullYear()

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ---------- email: click to copy ----------
const email = resume.contact.email
const copied = ref(false)
let copiedTimer = 0

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(email)
  } catch {
    // older browsers / insecure origins
    const t = document.createElement('textarea')
    t.value = email
    document.body.appendChild(t)
    t.select()
    document.execCommand('copy')
    t.remove()
  }
  copied.value = false
  clearTimeout(copiedTimer)
  requestAnimationFrame(() => { copied.value = true })
  copiedTimer = window.setTimeout(() => { copied.value = false }, 1200)
}

// ---------- tail: play with it ----------
// The .riv's state is a direct blend: a rest pose, the sway loop (input
// 'idle', 0..100) and a left/right lean per bone (l0 r0 l1 r1 l2 r2, 100 =
// LEAN_MAX radians). Brushing the pointer across the tail kicks a three-joint
// spring chain; each joint lags the one above it, so the tail whips. While
// it's being played with the sway fades out, and once it has been left alone
// and settled the sway fades back in.
const art = ref<InstanceType<typeof RiveCanvas> | null>(null)
const AB_W = 3840, AB_H = 2160                         // footer artboard
const TAIL = { x0: 1150, x1: 2450, y0: 450, y1: 1850 } // rough box, artboard units
const LEAN_MAX = 0.6                                   // radians at input 100 (brush.py)
const STIFF = [22, 30, 40]                             // root .. tip
const DAMP = 2.4
const INERTIA = 0.55                                   // how much a joint lags its parent
const LIMIT = [0.22, 0.28, 0.32]                       // radians per joint
const KICK = 0.018                                     // rad/s per px of pointer travel
const IDLE_OUT = 420, IDLE_IN = 90                     // idle fade, units per second
const HOLD_MS = 900                                    // quiet time before the sway returns
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const ang = [0, 0, 0], vel = [0, 0, 0]
let idle = 100, lastHit = 0, raf = 0, last = 0, lastX: number | null = null
type In = { value: number | boolean } | undefined
let inputs: { idle: In; l: In[]; r: In[] } | null = null

function getInputs() {
  if (inputs) return inputs
  const c = art.value
  if (!c?.input('idle')) return null
  inputs = { idle: c.input('idle'), l: [0, 1, 2].map((i) => c.input(`l${i}`)), r: [0, 1, 2].map((i) => c.input(`r${i}`)) }
  return inputs
}

/** Only the drawn tail counts, not the box around it: the pixel under the
 *  pointer has to be something other than the red field. */
function overTail(e: PointerEvent, el: HTMLElement) {
  const canvas = el.querySelector('canvas')
  const ctx = canvas?.getContext('2d', { willReadFrequently: true } as CanvasRenderingContext2DSettings)
  if (!canvas || !ctx) return true
  const r = canvas.getBoundingClientRect()
  const px = Math.round(((e.clientX - r.left) / r.width) * canvas.width)
  const py = Math.round(((e.clientY - r.top) / r.height) * canvas.height)
  const [R, G, B] = ctx.getImageData(px, py, 1, 1).data
  const red = R > 200 && G < 90 && B < 110
  return !red
}

function onTail(e: PointerEvent) {
  if (reduced || e.pointerType === 'touch') return
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const sc = Math.max(r.width / AB_W, r.height / AB_H)   // fit: Cover, centred
  const ax = (e.clientX - r.left - (r.width - AB_W * sc) / 2) / sc
  const ay = (e.clientY - r.top - (r.height - AB_H * sc) / 2) / sc
  const dx = lastX === null ? 0 : e.clientX - lastX
  lastX = e.clientX
  if (ax < TAIL.x0 || ax > TAIL.x1 || ay < TAIL.y0 || ay > TAIL.y1 || !dx) return
  if (!overTail(e, el)) return
  // the joint nearest the pointer takes the kick; the ones above it get part
  const hit = Math.min(2, Math.floor(((ay - TAIL.y0) / (TAIL.y1 - TAIL.y0)) * 3))
  for (let i = 0; i <= hit; i++) {
    vel[i] = Math.max(-2.5, Math.min(2.5, vel[i] + dx * KICK * (i === hit ? 1 : 0.5)))
  }
  lastHit = performance.now()
  if (!raf) { last = lastHit; raf = requestAnimationFrame(step) }
}

function onLeave() { lastX = null }

function step(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000)
  last = now
  let parentAcc = 0, energy = 0
  for (let i = 0; i < 3; i++) {
    const acc = -STIFF[i] * ang[i] - DAMP * vel[i] - INERTIA * parentAcc
    vel[i] += acc * dt
    ang[i] += vel[i] * dt
    if (Math.abs(ang[i]) > LIMIT[i]) {              // soft stop at the limit
      ang[i] = Math.sign(ang[i]) * LIMIT[i]
      vel[i] *= -0.3
    }
    parentAcc = acc
    energy += ang[i] * ang[i] + 0.02 * vel[i] * vel[i]
  }
  const quiet = now - lastHit > HOLD_MS && energy < 0.0004
  idle = quiet ? Math.min(100, idle + IDLE_IN * dt) : Math.max(0, idle - IDLE_OUT * dt)

  const io = getInputs()
  if (io) {
    if (io.idle) io.idle.value = idle
    for (let i = 0; i < 3; i++) {
      const m = Math.min(100, (Math.abs(ang[i]) / LEAN_MAX) * 100)
      // positive angle = tail to the right
      if (io.r[i]) io.r[i]!.value = ang[i] > 0 ? m : 0
      if (io.l[i]) io.l[i]!.value = ang[i] < 0 ? m : 0
    }
  }
  if (quiet && idle >= 100) {
    ang.fill(0); vel.fill(0)
    raf = 0
    return
  }
  raf = requestAnimationFrame(step)
}

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearTimeout(copiedTimer)
})
</script>

<template>
  <footer class="footer">
    <!-- full width: the tail hangs down the middle, the call sits on the red
         field in black, the way the hero's copy does -->
    <div class="footer__stage" @pointermove="onTail" @pointerleave="onLeave">
      <RiveCanvas
        ref="art"
        class="footer__art"
        src="/cat-follow-mouse.riv"
        artboard="footer"
        fit="Cover"
        alignment="Center"
      />
      <div class="footer__say">
        <h2>SAY HI.</h2>
        <div class="footer__actions">
          <button type="button" class="footer__mail" title="Copy email" @click="copyEmail">
            {{ email }}
            <Transition name="copied">
              <span v-if="copied" class="footer__copied" aria-hidden="true">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="8" y="8" width="12" height="12" rx="2" />
                  <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                </svg>
                Copied!
              </span>
            </Transition>
          </button>
        </div>
        <span class="sr-only" aria-live="polite">{{ copied ? 'Email copied' : '' }}</span>
      </div>
      <span class="footer__caption">FIG. 02 — TAIL</span>
    </div>

    <ul class="footer__links">
      <li v-for="link in links" :key="link.href">
        <a :href="link.href" target="_blank" rel="noreferrer" :aria-label="link.label" :title="link.label">
          <SocialIcon :name="link.icon" />
        </a>
      </li>
    </ul>

    <div class="footer__rail">
      <span>© {{ year }} CLAYTON CRUSE</span>
      <span>BUILT WITH VUE * RIVE</span>
      <button type="button" @click="toTop">BACK TO TOP ↑</button>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  display: flex;
  flex-direction: column;
}

/* ---------- stage: the tail, full width ---------- */

.footer__stage {
  position: relative;
  height: clamp(22rem, 72dvh, 52rem);
  overflow: hidden;
  border-bottom: 1px solid var(--page-ink);
}

.footer__art {
  position: absolute;
  inset: 0;
}

.footer__art :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* sits on the red field, so it takes the hero's black ink */
.footer__say {
  position: absolute;
  left: clamp(0.85rem, 2vw, 1.6rem);
  bottom: clamp(1.2rem, 5vh, 3rem);
  display: flex;
  flex-direction: column;
  gap: clamp(0.6rem, 2vh, 1.2rem);
  color: var(--color-pure-black);
  pointer-events: none;
}

.footer__say h2 {
  margin: 0;
  font-size: clamp(2.6rem, min(9vw, 15vh), 9rem);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.055em;
  color: var(--color-pure-black);
}

.footer__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.6rem clamp(2.4rem, 4vw, 3.4rem);
  pointer-events: auto;
}

.footer__mail {
  position: relative;
  padding: 0;
  border: 0;
  border-bottom: 2px solid var(--color-pure-black);
  background: none;
  color: var(--color-pure-black);
  font: 700 clamp(0.75rem, 1.5vw, 1.25rem) / 1.3 var(--font-mono);
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition: box-shadow 160ms ease-out;
}

/* the copy icon: in, a beat, out — one small move each way */
.footer__copied {
  position: absolute;
  left: calc(100% + 0.6em);
  top: 50%;
  display: flex;
  align-items: center;
  gap: 0.35em;
  margin-top: calc(-0.8em - 1px);
  padding: 0.3em 0.45em;
  border-radius: 4px;
  background: var(--color-pure-black);
  color: var(--color-red);
  font-size: 0.7em;
  line-height: 1;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.footer__copied svg {
  width: 1.4em;
  height: 1.4em;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* a plain fade and a short slide, no scaling: rises in from below, then
   carries on up and out */
.copied-enter-active { transition: opacity 200ms ease-out, transform 200ms ease-out; }
.copied-leave-active { transition: opacity 200ms ease-in, transform 200ms ease-in; }
.copied-enter-from { opacity: 0; transform: translateY(4px); }
.copied-leave-to { opacity: 0; transform: translateY(-4px); }

.footer__mail:hover,
.footer__mail:focus-visible {
  box-shadow: 0 2px 0 var(--color-pure-black);   /* thicker rule, no reflow */
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* ---------- links ---------- */

.footer__links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  border-bottom: 1px solid var(--page-ink);
}

.footer__links li {
  flex: 1;
}

.footer__links li + li {
  border-left: 1px solid var(--page-ink);
}

/* one icon per cell */
.footer__links a {
  display: grid;
  place-items: center;
  padding: clamp(0.8rem, 2.2vh, 1.3rem) 0;
  color: var(--page-ink);
  font-size: clamp(1.3rem, 2vw, 1.8rem);
}

/* Hover inverts the cell — flat, no fades. */
.footer__links a:hover,
.footer__links a:focus-visible {
  background: var(--page-ink);
  color: var(--page-bg);
  --knock: var(--page-ink);
}

/* ---------- bottom rail ---------- */

.footer__rail {
  display: flex;
  font-size: clamp(0.5rem, 0.7vw, 0.66rem);
  letter-spacing: 0.18em;
}

.footer__rail > * {
  flex: 1;
  padding: 0.7rem clamp(0.85rem, 2vw, 1.6rem);
}

.footer__rail > * + * {
  border-left: 1px solid var(--page-ink);
}

.footer__rail button {
  border: 0;
  border-left: 1px solid var(--page-ink);
  text-align: left;
  font: inherit;
  letter-spacing: inherit;
  color: var(--page-ink);
}

.footer__rail button:hover,
.footer__rail button:focus-visible {
  background: var(--page-ink);
  color: var(--page-bg);
}

.footer__caption {
  position: absolute;
  right: 0.9rem;
  bottom: 0.7rem;
  color: var(--color-pure-black);
  font-size: clamp(0.45rem, 0.6vw, 0.62rem);
  letter-spacing: 0.2em;
}

@media (max-width: 900px) {
  .footer__links a { padding: 0.9rem 0; }
  .footer__say h2 { font-size: clamp(2.6rem, 14vw, 4rem); }
}

@media (max-width: 700px) {
  /* the call drops below the tail, onto the red, instead of over it */
  .footer__stage { height: auto; background: var(--color-red); }
  .footer__art { position: relative; height: 62dvh; }
  .footer__say { position: static; padding: 0.5rem 1rem 1.8rem; }
  .footer__mail { font-size: 1rem; }
  .footer__caption { display: none; }
  .footer__links a { padding: 1.1rem 0; font-size: 1.5rem; }
  /* the rail stacks: one line each */
  .footer__rail { flex-direction: column; font-size: 0.68rem; }
  .footer__rail > * { padding: 0.85rem 1rem; }
  .footer__rail > * + *,
  .footer__rail button { border-left: 0; border-top: 1px solid var(--page-ink); }
}
</style>
