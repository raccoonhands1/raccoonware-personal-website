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

// ---------- tail: brush it and it gives a little ----------
// The .riv blends three sway loops on a number input 'brush' (-100..100,
// +100 leans left). Pointer movement across the tail's area kicks a damped
// spring, and the spring's position drives the input.
const art = ref<InstanceType<typeof RiveCanvas> | null>(null)
const AB_W = 3840, AB_H = 2160                     // footer artboard
const TAIL = { x0: 1150, x1: 2450, y0: 150, y1: 1850 } // tail area, artboard units
const STIFF = 42, DAMP = 6.5, KICK = 4, MAX_V = 240, MAX_X = 32
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

let pos = 0, vel = 0, raf = 0, last = 0, lastX: number | null = null

function onTail(e: PointerEvent) {
  if (reduced || e.pointerType === 'touch') return
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const s = Math.max(r.width / AB_W, r.height / AB_H)   // fit: Cover, centred
  const ax = (e.clientX - r.left - (r.width - AB_W * s) / 2) / s
  const ay = (e.clientY - r.top - (r.height - AB_H * s) / 2) / s
  const dx = lastX === null ? 0 : e.clientX - lastX
  lastX = e.clientX
  if (ax < TAIL.x0 || ax > TAIL.x1 || ay < TAIL.y0 || ay > TAIL.y1 || !dx) return
  vel = Math.max(-MAX_V, Math.min(MAX_V, vel + dx * KICK))
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(step) }
}

function onLeave() { lastX = null }

function step(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000)
  last = now
  vel += (-STIFF * pos - DAMP * vel) * dt
  pos = Math.max(-MAX_X, Math.min(MAX_X, pos + vel * dt))
  const input = art.value?.input('brush')
  if (input) input.value = -pos                    // pointer right -> lean right
  if (Math.abs(pos) < 0.05 && Math.abs(vel) < 0.5) {
    pos = vel = 0
    if (input) input.value = 0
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
  /* the art starts a little lower: the band above it is the ceiling's own
     black, so the tail just hangs further down */
  .footer__stage {
    height: auto;
    padding-top: 8dvh;
    background: linear-gradient(var(--color-black) 8dvh, var(--color-red) 8dvh);
  }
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
