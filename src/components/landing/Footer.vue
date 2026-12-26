<script setup lang="ts">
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
</script>

<template>
  <footer class="footer">
    <!-- full width: the tail hangs down the middle, the call sits on the red
         field in black, the way the hero's copy does -->
    <div class="footer__stage">
      <RiveCanvas
        class="footer__art"
        src="/cat-follow-mouse.riv"
        artboard="footer"
        fit="Cover"
        alignment="Center"
      />
      <div class="footer__say">
        <h2>SAY HI.</h2>
        <a class="footer__mail" :href="`mailto:${resume.contact.email}`">
          {{ resume.contact.email }}<span aria-hidden="true"> →</span>
        </a>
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
      <span>BUILT WITH VUE * RIVE * THREE</span>
      <button type="button" @click="toTop">BACK TO TOP ↑</button>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  border-top: 1px solid var(--page-ink);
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

.footer__mail {
  align-self: flex-start;
  pointer-events: auto;
  color: var(--color-pure-black);
  text-decoration: none;
  font-size: clamp(0.75rem, 1.5vw, 1.25rem);
  font-weight: 700;
  letter-spacing: -0.01em;
  border-bottom: 2px solid var(--color-pure-black);
  overflow-wrap: anywhere;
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
  .footer__rail { flex-wrap: wrap; }
}
</style>
