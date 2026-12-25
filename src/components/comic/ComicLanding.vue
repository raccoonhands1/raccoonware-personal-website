<script setup lang="ts">
import PageShell from '../layout/PageShell.vue'
import RiveCanvas from '../rive/RiveCanvas.vue'
import { resume } from '../../data/resume'

// Mockup: the landing as a comic page. The black frame is the page edge;
// sections are panels with thick ink borders on halftone paper; the bolts
// double as action lines and the cat gets a speech bubble.

const PICKED: { title: string; hook: string; badge?: string }[] = [
  { title: 'Neurofocus', hook: 'Software for an EEG focus tracker, built on signal-analysis research.' },
  { title: 'NeuralNurse', hook: 'Wearable face recognition for dementia patients. Built in 9 hours.', badge: '2ND PLACE' },
  { title: 'Catchup', hook: 'Multi-agent research feed that tailors papers to your company.', badge: 'GROQ + MULTION AWARDS' },
  { title: 'VibeCut', hook: 'A large-scale video project built with a team of four.' },
]

const links = [
  { label: 'GITHUB', href: resume.social.github },
  { label: 'LINKEDIN', href: resume.social.linkedin },
  { label: 'INSTAGRAM', href: resume.social.instagram },
  { label: 'TWITTER', href: resume.social.twitter },
]
</script>

<template>
  <PageShell>
    <div class="comic">
      <!-- Row 1: masthead strip -->
      <header class="panel panel--strip">
        <span class="masthead">CLAYTON CRUSE</span>
        <nav class="masthead__nav">
          <RouterLink to="/resume">RESUME</RouterLink>
          <RouterLink to="/blog">BLOG</RouterLink>
          <RouterLink to="/space">SPACE</RouterLink>
        </nav>
        <span class="issue">ISSUE #01 · 2026</span>
      </header>

      <!-- Row 2: splash -->
      <section class="splash">
        <div class="panel panel--cat">
          <div class="speed" aria-hidden="true" />
          <div class="halftone" aria-hidden="true" />
          <RiveCanvas
            class="cat"
            src="/cat-follow-mouse.riv"
            fit="Contain"
            alignment="Center"
            forward-pointer
          />
          <p class="bubble bubble--cat">I write software for things that <em>sense</em>.</p>
          <span class="sfx sfx--zap" aria-hidden="true">ZAP!</span>
        </div>

        <div class="splash__side">
          <div class="panel panel--caption">
            <span class="caption-tag">CHAPTER 01</span>
            <h1>SOFTWARE<br />ENGINEER.</h1>
          </div>
          <div class="panel panel--beats">
            <ol>
              <li><span>1</span> Read the spec.</li>
              <li><span>2</span> Write the code.</li>
              <li><span>3</span> Ship it.</li>
            </ol>
          </div>
          <div class="panel panel--now">
            <span class="caption-tag caption-tag--ink">MEANWHILE…</span>
            <p>Building <b>Ascent : Fitness Battles</b></p>
          </div>
        </div>
      </section>

      <!-- Row 3: work, one panel per project -->
      <section class="work">
        <div class="panel panel--title">
          <h2>SELECTED<br />WORK</h2>
          <span class="sfx sfx--small" aria-hidden="true">KRAK!</span>
        </div>
        <article v-for="(p, i) in PICKED" :key="p.title" class="panel panel--project">
          <span class="num">{{ String(i + 1).padStart(2, '0') }}</span>
          <h3>{{ p.title }}</h3>
          <p>{{ p.hook }}</p>
          <span v-if="p.badge" class="stamp">{{ p.badge }}</span>
        </article>
      </section>

      <!-- Row 4: contact + tail -->
      <section class="end">
        <div class="panel panel--contact">
          <p class="bubble bubble--big">SAY HI!</p>
          <a class="mail" :href="`mailto:${resume.contact.email}`">{{ resume.contact.email }} →</a>
          <ul class="links">
            <li v-for="l in links" :key="l.href">
              <a :href="l.href" target="_blank" rel="noreferrer">{{ l.label }} ↗</a>
            </li>
          </ul>
        </div>
        <div class="panel panel--tail">
          <RiveCanvas src="/cat-follow-mouse.riv" artboard="footer" fit="Cover" alignment="TopCenter" />
          <span class="caption-tag caption-tag--corner">TO BE CONTINUED…</span>
        </div>
      </section>
    </div>
  </PageShell>
</template>

<style scoped>
.comic {
  --ink: var(--color-black);
  --paper: #f4ede2;
  --pink: var(--color-red);
  --border: 4px;

  display: grid;
  gap: 14px;
  padding: 14px;
  background-color: var(--paper);
  /* halftone paper */
  background-image: radial-gradient(color-mix(in srgb, var(--ink) 9%, transparent) 1px, transparent 1.4px);
  background-size: 7px 7px;
  color: var(--ink);
  font-family: var(--font-mono);
}

.panel {
  position: relative;
  border: var(--border) solid var(--ink);
  background: var(--paper);
  overflow: hidden;
}

/* ---------- masthead ---------- */

.panel--strip {
  display: flex;
  align-items: center;
  gap: 2rem;
  padding: 0.6rem 1.2rem;
  background: var(--ink);
  color: var(--paper);
}

.masthead {
  font-family: 'Anton', sans-serif;
  font-size: 1.6rem;
  letter-spacing: 0.04em;
  color: var(--pink);
}

.masthead__nav {
  display: flex;
  gap: 1.6rem;
  flex: 1;
}

.masthead__nav a {
  color: var(--paper);
  text-decoration: none;
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.2em;
}

.masthead__nav a:hover {
  color: var(--pink);
}

.issue {
  font-size: 0.7rem;
  letter-spacing: 0.2em;
}

/* ---------- splash ---------- */

.splash {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 14px;
  min-height: 78vh;
}

.panel--cat {
  background: var(--pink);
  min-height: 520px;
  /* a slanted right edge, like a dynamic manga panel */
  clip-path: polygon(0 0, 100% 0, 94% 100%, 0 100%);
}

.speed {
  position: absolute;
  inset: -50%;
  background: repeating-conic-gradient(
    from 0deg at 60% 45%,
    color-mix(in srgb, var(--ink) 14%, transparent) 0deg 1.2deg,
    transparent 1.2deg 7deg
  );
}

.halftone {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(color-mix(in srgb, var(--paper) 40%, transparent) 1.3px, transparent 1.8px);
  background-size: 9px 9px;
  mask-image: radial-gradient(circle at 60% 45%, transparent 30%, #000 75%);
}

.cat {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.bubble {
  position: absolute;
  margin: 0;
  padding: 0.9rem 1.2rem;
  background: var(--paper);
  border: 3px solid var(--ink);
  border-radius: 50% / 45%;
  font-family: 'Anton', sans-serif;
  font-size: clamp(1rem, 1.8vw, 1.6rem);
  line-height: 1.15;
  text-align: center;
  letter-spacing: 0.02em;
}

.bubble em {
  font-style: normal;
  color: var(--pink);
  -webkit-text-stroke: 1px var(--ink);
}

/* the tail: an ink triangle with a paper triangle inset over it */
.bubble::before,
.bubble::after {
  content: '';
  position: absolute;
  right: 26%;
  border-style: solid;
  transform: skewX(-24deg);
}

.bubble::before {
  bottom: -26px;
  border-width: 26px 12px 0 12px;
  border-color: var(--ink) transparent transparent;
}

.bubble::after {
  bottom: -19px;
  margin-right: 3px;
  border-width: 21px 9px 0 9px;
  border-color: var(--paper) transparent transparent;
}

.bubble--cat {
  left: 6%;
  top: 8%;
  max-width: 15ch;
  transform: rotate(-3deg);
}

.sfx {
  position: absolute;
  font-family: 'Bangers', sans-serif;
  color: #ffd23f;
  -webkit-text-stroke: 3px var(--ink);
  paint-order: stroke fill;
  letter-spacing: 0.04em;
  pointer-events: none;
}

.sfx--zap {
  left: 6%;
  bottom: 6%;
  font-size: clamp(3rem, 7vw, 6.5rem);
  transform: rotate(-12deg);
}

.sfx--small {
  right: 10%;
  bottom: 12%;
  font-size: 2.4rem;
  transform: rotate(8deg);
}

.splash__side {
  display: grid;
  grid-template-rows: auto auto 1fr;
  gap: 14px;
}

.panel--caption {
  padding: 1.2rem 1.4rem 1.4rem;
}

.caption-tag {
  display: inline-block;
  padding: 0.25rem 0.6rem;
  background: var(--pink);
  border: 2px solid var(--ink);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.2em;
}

.caption-tag--ink {
  background: var(--ink);
  color: var(--paper);
}

.panel--caption h1 {
  margin: 0.8rem 0 0;
  font-family: 'Anton', sans-serif;
  font-weight: 400;
  font-size: clamp(2.6rem, 5.2vw, 5rem);
  line-height: 0.95;
  letter-spacing: 0.01em;
}

.panel--beats {
  background: var(--ink);
  color: var(--paper);
  padding: 1rem 1.4rem;
}

.panel--beats ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.5rem;
  font-family: 'Anton', sans-serif;
  font-size: clamp(1.2rem, 2vw, 1.8rem);
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.panel--beats span {
  display: inline-grid;
  place-items: center;
  width: 1.6em;
  height: 1.6em;
  margin-right: 0.5rem;
  border-radius: 50%;
  background: var(--pink);
  color: var(--ink);
  font-size: 0.7em;
}

.panel--now {
  background:
    repeating-conic-gradient(from 0deg at 85% 120%,
      color-mix(in srgb, var(--ink) 12%, transparent) 0deg 1.5deg, transparent 1.5deg 8deg),
    var(--pink);
  padding: 1.2rem 1.4rem;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.6rem;
  font-size: 0.95rem;
}

.panel--now p {
  margin: 0;
  padding: 0.6rem 0.8rem;
  align-self: flex-start;
  background: var(--paper);
  border: 3px solid var(--ink);
  font-weight: 600;
}

/* ---------- work ---------- */

.work {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) repeat(2, minmax(0, 1fr));
  grid-auto-rows: minmax(190px, auto);
  gap: 14px;
}

.panel--title {
  grid-row: span 2;
  background: var(--pink);
  display: flex;
  align-items: center;
  padding: 1.4rem;
}

.panel--title h2 {
  margin: 0;
  font-family: 'Anton', sans-serif;
  font-weight: 400;
  font-size: clamp(2.4rem, 5vw, 4.6rem);
  line-height: 0.95;
}

.panel--project {
  padding: 1.1rem 1.3rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  transition: transform 120ms ease-out;
}

.panel--project:hover {
  transform: translate(-3px, -3px);
  box-shadow: 6px 6px 0 var(--ink);
}

.num {
  font-family: 'Anton', sans-serif;
  font-size: 2.2rem;
  line-height: 1;
  color: var(--pink);
  -webkit-text-stroke: 1.5px var(--ink);
}

.panel--project h3 {
  margin: 0;
  font-family: 'Anton', sans-serif;
  font-weight: 400;
  font-size: 1.7rem;
  letter-spacing: 0.02em;
}

.panel--project p {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.5;
}

.stamp {
  position: absolute;
  right: 0.8rem;
  top: 0.9rem;
  padding: 0.25rem 0.55rem;
  border: 2px solid var(--ink);
  background: #ffd23f;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  transform: rotate(4deg);
}

/* ---------- end ---------- */

.end {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 14px;
  min-height: 60vh;
}

.panel--contact {
  padding: 2rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1.6rem;
}

.bubble--big {
  position: relative;
  align-self: flex-start;
  font-size: clamp(2.6rem, 6vw, 5.4rem);
  padding: 1rem 2.2rem;
  transform: rotate(-2deg);
}

.mail {
  color: var(--ink);
  font-weight: 800;
  font-size: 1.1rem;
  text-decoration-thickness: 2px;
}

.links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.links a {
  display: inline-block;
  padding: 0.4rem 0.8rem;
  border: 3px solid var(--ink);
  background: var(--pink);
  color: var(--ink);
  font-weight: 800;
  font-size: 0.8rem;
  letter-spacing: 0.14em;
  text-decoration: none;
  box-shadow: 4px 4px 0 var(--ink);
}

.links a:hover {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 var(--ink);
}

.panel--tail {
  background: var(--pink);
  min-height: 420px;
}

.panel--tail :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.caption-tag--corner {
  position: absolute;
  right: 1rem;
  bottom: 1rem;
  background: var(--paper);
}

@media (max-width: 900px) {
  .splash,
  .work,
  .end {
    grid-template-columns: 1fr;
  }

  .panel--title {
    grid-row: auto;
  }

  .panel--cat {
    clip-path: none;
  }
}
</style>
