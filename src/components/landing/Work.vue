<script setup lang="ts">
import { resume } from '../../data/resume'
import Ticker from './Ticker.vue'

// Selected, not exhaustive — four that show range rather than the whole list.
const PICKED = ['Neurofocus', 'NeuralNurse', 'Catchup', 'VibeCut']

const projects = PICKED
  .map((title, i) => {
    const match = resume.experience.find((p) => p.title === title)
    return match
      ? { index: String(i + 1).padStart(2, '0'), title: match.title, blurb: match.points[0] ?? '' }
      : null
  })
  .filter((p): p is { index: string; title: string; blurb: string } => p !== null)

const awards = resume.achievements

const ticker = [
  '10110100011101',
  'SELECTED WORK',
  '01001110100011',
  'HARDWARE · VISION · AGENTS',
]
</script>

<template>
  <section class="work">
    <header class="work__head">
      <h2>SELECTED WORK</h2>
      <span class="work__count">{{ projects.length }} OF {{ resume.experience.length }}</span>
    </header>

    <ol class="projects">
      <li v-for="project in projects" :key="project.title">
        <span class="projects__index">{{ project.index }}</span>
        <div class="projects__body">
          <h3>{{ project.title }}</h3>
          <p>{{ project.blurb }}</p>
        </div>
      </li>
    </ol>

    <Ticker :items="ticker" :duration="48" />

    <div class="awards">
      <span class="awards__label">AWARDS &amp; PROOF</span>
      <ul>
        <li v-for="award in awards" :key="award">{{ award }}</li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.work {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  border-top: 1px solid var(--page-ink);
}

.work__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(0.9rem, 2.5vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
}

.work__head h2 {
  margin: 0;
  font-size: clamp(1.1rem, 3.4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--page-ink-strong);
}

.work__count {
  font-size: clamp(0.5rem, 0.72vw, 0.7rem);
  letter-spacing: 0.2em;
}

/* ---------- projects ---------- */

.projects {
  list-style: none;
  margin: 0;
  padding: 0;
}

.projects li {
  display: flex;
  gap: clamp(0.75rem, 2.5vw, 2.5rem);
  padding: clamp(0.75rem, 2vh, 1.4rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
}

.projects__index {
  flex: none;
  padding-top: 0.35em;
  font-size: clamp(0.5rem, 0.72vw, 0.7rem);
  letter-spacing: 0.1em;
  opacity: 0.75;
}

.projects__body {
  min-width: 0;
}

.projects__body h3 {
  margin: 0 0 0.4rem;
  font-size: clamp(0.9rem, 2vw, 1.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
}

.projects__body p {
  margin: 0;
  max-width: 62ch;
  font-size: clamp(0.58rem, 0.9vw, 0.82rem);
  line-height: 1.7;
}

/* ---------- awards ---------- */

.awards {
  padding: clamp(0.9rem, 2.5vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
}

.awards__label {
  display: block;
  margin-bottom: 0.75rem;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--page-ink);
  font-size: clamp(0.5rem, 0.72vw, 0.7rem);
  font-weight: 700;
  letter-spacing: 0.22em;
}

.awards ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: 0.3rem clamp(1rem, 3vw, 2.5rem);
}

.awards li {
  padding: 0.3rem 0;
  border-bottom: 1px solid var(--page-ink);
  font-size: clamp(0.55rem, 0.85vw, 0.78rem);
  line-height: 1.5;
}
</style>
