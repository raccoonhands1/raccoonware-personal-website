<script setup lang="ts">
import RiveCanvas from '../rive/RiveCanvas.vue'
import { resume } from '../../data/resume'

// The closing band mirrors the hero: copy in a ruled column on one side, the
// art (the cat's tail, swaying — `footer` › `sway` in the .riv) on the other.
const links = [
  { label: 'GITHUB', href: resume.social.github },
  { label: 'LINKEDIN', href: resume.social.linkedin },
  { label: 'INSTAGRAM', href: resume.social.instagram },
  { label: 'TWITTER', href: resume.social.twitter },
]

const year = new Date().getFullYear()

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="footer">
    <div class="footer__col">
      <header class="footer__head">
        <span class="footer__index">04</span>
        <span class="footer__rule" aria-hidden="true" />
        <span>CONTACT</span>
      </header>

      <div class="footer__say">
        <h2>SAY HI.</h2>
        <a class="footer__mail" :href="`mailto:${resume.contact.email}`">
          {{ resume.contact.email }}<span aria-hidden="true"> →</span>
        </a>
      </div>

      <ul class="footer__links">
        <li v-for="link in links" :key="link.href">
          <a :href="link.href" target="_blank" rel="noreferrer">
            <span>{{ link.label }}</span>
            <span aria-hidden="true">↗</span>
          </a>
        </li>
      </ul>

      <div class="footer__rail">
        <span>© {{ year }} CLAYTON CRUSE</span>
        <span>BUILT WITH VUE · RIVE · THREE</span>
        <button type="button" @click="toTop">BACK TO TOP ↑</button>
      </div>
    </div>

    <div class="footer__art">
      <RiveCanvas
        src="/cat-follow-mouse.riv"
        artboard="footer"
        fit="Cover"
        alignment="TopCenter"
      />
      <span class="footer__caption">FIG. 02 — TAIL</span>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  border-top: 1px solid var(--page-ink);
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.95fr);
  min-height: calc(85dvh - var(--frame-gutter) * 2);
}

/* ---------- copy column ---------- */

.footer__col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--page-ink);
}

.footer__head {
  display: flex;
  align-items: center;
  gap: clamp(0.5rem, 1.2vw, 0.9rem);
  padding: 0.75rem clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
  font-size: clamp(0.58rem, min(0.95vw, 1.6vh), 0.9rem);
  font-weight: 700;
  letter-spacing: 0.22em;
}

.footer__index {
  font-weight: 400;
  letter-spacing: 0.1em;
}

.footer__rule {
  width: clamp(0.9rem, 2.5vw, 2.5rem);
  height: 1px;
  background: var(--page-ink);
}

/* The one block that grows, so the links and rail sit on the floor. */
.footer__say {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: clamp(0.6rem, 2vh, 1.2rem);
  padding: clamp(1rem, 5vh, 3rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
}

.footer__say h2 {
  margin: 0;
  font-size: clamp(2.6rem, min(9vw, 15vh), 9rem);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.055em;
  color: var(--page-ink-strong);
}

.footer__mail {
  align-self: flex-start;
  color: var(--page-ink);
  text-decoration: none;
  font-size: clamp(0.75rem, 1.5vw, 1.25rem);
  font-weight: 700;
  letter-spacing: -0.01em;
  border-bottom: 1px solid var(--page-ink);
  overflow-wrap: anywhere;
}

/* ---------- links ---------- */

.footer__links {
  list-style: none;
  margin: 0;
  padding: 0;
}

.footer__links a {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: clamp(0.55rem, 1.6vh, 0.9rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
  color: var(--page-ink);
  text-decoration: none;
  font-size: clamp(0.8rem, 1.5vw, 1.2rem);
  font-weight: 800;
  letter-spacing: -0.02em;
}

/* Hover inverts the row — flat, no fades. */
.footer__links a:hover,
.footer__links a:focus-visible {
  background: var(--page-ink);
  color: var(--page-bg);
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

/* ---------- the tail ---------- */

.footer__art {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.footer__art :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.footer__caption {
  position: absolute;
  left: 0.9rem;
  bottom: 0.7rem;
  font-size: clamp(0.45rem, 0.6vw, 0.62rem);
  letter-spacing: 0.2em;
}

@media (max-width: 900px) {
  .footer {
    grid-template-columns: 1fr;
  }

  .footer__col {
    border-right: 0;
  }

  .footer__art {
    height: 60vh;
    border-top: 1px solid var(--page-ink);
  }

  .footer__rail {
    flex-wrap: wrap;
  }
}
</style>
