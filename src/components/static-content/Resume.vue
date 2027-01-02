<script setup lang="ts">
import PageShell from '../layout/PageShell.vue'
import SiteBar from '../layout/SiteBar.vue'
import { resume } from '../../data/resume'

const pad = (i: number) => String(i + 1).padStart(2, '0')
const { contact } = resume
</script>

<template>
  <PageShell>
    <div class="page">
      <SiteBar />

      <header class="head">
        <h1>RESUME</h1>
        <p class="head__meta copyable">
          <span>{{ contact.name }}</span>
          <span>{{ contact.location }}</span>
          <span>{{ contact.phone }}</span>
          <a :href="`mailto:${contact.email}`">{{ contact.email }}</a>
        </p>
      </header>

      <section class="band">
        <h2><span>01</span> PROJECTS</h2>
        <ol class="rows copyable">
          <li v-for="project in resume.experience" :key="project.title">
            <h3>{{ project.title }}</h3>
            <ul>
              <li v-for="point in project.points" :key="point">{{ point }}</li>
            </ul>
          </li>
          <li>
            <h3>{{ resume.leadership[0] }}</h3>
            <ul>
              <li v-for="point in resume.leadership.slice(1)" :key="point">{{ point }}</li>
            </ul>
          </li>
        </ol>
      </section>

      <section class="band">
        <h2><span>02</span> AWARDS</h2>
        <ol class="list copyable">
          <li v-for="(award, i) in resume.achievements" :key="award">
            <span class="list__index">{{ pad(i) }}</span>{{ award }}
          </li>
        </ol>
      </section>

      <div class="split">
        <section class="band">
          <h2><span>03</span> SKILLS</h2>
          <div class="tags copyable">
            <span v-for="skill in resume.technicalSkills" :key="skill">{{ skill }}</span>
          </div>
        </section>

        <section class="band">
          <h2><span>04</span> COURSES</h2>
          <ul class="list copyable">
            <li v-for="course in resume.relevantCourses" :key="course">{{ course }}</li>
          </ul>
        </section>
      </div>

      <div class="split">
        <section class="band">
          <h2><span>05</span> EDUCATION</h2>
          <ul class="list copyable">
            <li v-for="edu in resume.education" :key="edu">{{ edu }}</li>
          </ul>
        </section>

        <section class="band">
          <h2><span>06</span> INTERESTS</h2>
          <ul class="list copyable">
            <li v-for="interest in resume.interests" :key="interest">{{ interest }}</li>
          </ul>
        </section>
      </div>
    </div>
  </PageShell>
</template>

<style scoped>
.page {
  font-family: var(--font-mono);
  color: var(--page-ink);
}

/* ---------- head ---------- */

.head {
  padding: clamp(1rem, 4vh, 2.5rem) clamp(0.85rem, 2vw, 1.6rem) clamp(0.8rem, 2vh, 1.4rem);
  border-bottom: 1px solid var(--page-ink);
}

.head h1 {
  margin: 0;
  font-size: clamp(2.4rem, 9vw, 8rem);
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.055em;
  color: var(--page-ink-strong);
}

.head__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem clamp(1rem, 3vw, 2.5rem);
  margin: 1rem 0 0;
  font-size: clamp(0.55rem, 0.8vw, 0.72rem);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.head__meta a {
  color: inherit;
  border-bottom: 1px solid var(--page-ink);
}

/* ---------- bands ---------- */

.band {
  border-bottom: 1px solid var(--page-ink);
  min-width: 0;
}

.band h2 {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  margin: 0;
  padding: clamp(0.6rem, 1.6vh, 1rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
  font-size: clamp(1rem, 2.4vw, 2rem);
  font-weight: 800;
  letter-spacing: -0.045em;
  color: var(--page-ink-strong);
}

.band h2 span {
  font-size: clamp(0.5rem, 0.7vw, 0.7rem);
  font-weight: 400;
  letter-spacing: 0.1em;
  color: var(--page-ink);
}

.split {
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.split > .band + .band {
  border-left: 1px solid var(--page-ink);
}

/* ---------- project rows ---------- */

.rows,
.rows ul,
.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.rows > li {
  display: grid;
  grid-template-columns: minmax(10rem, 0.32fr) 1fr;
  gap: clamp(0.75rem, 2.5vw, 2.5rem);
  padding: clamp(0.75rem, 2vh, 1.3rem) clamp(0.85rem, 2vw, 1.6rem);
}

.rows > li + li {
  border-top: 1px solid var(--page-ink);
}

.rows h3 {
  margin: 0;
  font-size: clamp(0.9rem, 1.6vw, 1.3rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  text-transform: uppercase;
}

.rows ul li {
  max-width: 72ch;
  font-size: clamp(0.62rem, 0.9vw, 0.82rem);
  line-height: 1.7;
}

.rows ul li + li {
  margin-top: 0.5rem;
}

/* ---------- plain lists ---------- */

.list li {
  display: flex;
  gap: 1rem;
  padding: 0.45rem clamp(0.85rem, 2vw, 1.6rem);
  font-size: clamp(0.6rem, 0.85vw, 0.8rem);
  line-height: 1.5;
}

.list li + li {
  border-top: 1px solid var(--page-ink);
}

.list__index {
  -webkit-user-select: none;   /* just decoration */
  user-select: none;
  flex: none;
  font-size: 0.85em;
  letter-spacing: 0.1em;
  padding-top: 0.1em;
}

/* ---------- tags ---------- */

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  padding: clamp(0.75rem, 2vh, 1.2rem) clamp(0.85rem, 2vw, 1.6rem);
}

.tags span {
  border: 1px solid var(--page-ink);
  padding: 0.25rem 0.6rem;
  font-size: clamp(0.5rem, 0.72vw, 0.68rem);
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

@media (max-width: 760px) {
  .split,
  .rows > li {
    grid-template-columns: 1fr;
  }

  .split > .band + .band {
    border-left: 0;
  }
}
</style>
