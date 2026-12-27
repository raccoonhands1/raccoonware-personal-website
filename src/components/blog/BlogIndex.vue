<script setup lang="ts">
import { computed } from 'vue'
import PageShell from '../layout/PageShell.vue'
import { posts, stamp } from '../../blog/posts'

// The blog as a ledger: one ruled row per post, newest first, grouped by year.
const years = computed(() => {
  const by = new Map<string, typeof posts>()
  for (const p of posts) {
    const y = p.date.slice(0, 4)
    if (!by.has(y)) by.set(y, [])
    by.get(y)!.push(p)
  }
  return [...by.entries()]
})
</script>

<template>
  <PageShell>
    <section class="blog">
      <RouterLink to="/" class="blog__home">← CLAYTON CRUSE</RouterLink>
      <header class="blog__head">
        <h1>BLOG</h1>
        <span class="blog__count">{{ posts.length }} {{ posts.length === 1 ? 'POST' : 'POSTS' }}</span>
      </header>

      <p v-if="!posts.length" class="blog__empty">NOTHING HERE YET.</p>

      <div v-for="[year, list] in years" :key="year" class="year">
        <div class="year__label">{{ year }}</div>
        <ol class="list">
          <li v-for="p in list" :key="p.slug">
            <RouterLink :to="`/blog/${p.slug}`" class="row">
              <span class="row__date">{{ stamp(p.date) }}</span>
              <span class="row__main">
                <span class="row__title">{{ p.title }}<em v-if="p.draft" class="row__draft">DRAFT</em></span>
                <span v-if="p.summary" class="row__summary">{{ p.summary }}</span>
              </span>
              <span class="row__time">{{ p.minutes }} MIN</span>
            </RouterLink>
          </li>
        </ol>
      </div>
    </section>
  </PageShell>
</template>

<style scoped>
.blog {
  font-family: var(--font-mono);
  color: var(--page-ink);
}

.blog__home {
  display: inline-block;
  margin: clamp(1rem, 3vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem) 0;
  color: var(--page-ink);
  text-decoration: none;
  font-size: clamp(0.62rem, 0.8vw, 0.78rem);
  font-weight: 700;
  letter-spacing: 0.22em;
}

.blog__home:hover,
.blog__home:focus-visible {
  background: var(--color-pure-black);
  color: var(--page-bg);
}

.blog__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(1.2rem, 5vh, 3rem) clamp(0.85rem, 2vw, 1.6rem) clamp(0.8rem, 2vh, 1.2rem);
  border-bottom: 1px solid var(--page-ink);
}

.blog__head h1 {
  margin: 0;
  font-size: clamp(3rem, 12vw, 10rem);
  font-weight: 800;
  line-height: 0.85;
  letter-spacing: -0.06em;
  color: var(--page-ink-strong);
}

.blog__count {
  font-size: clamp(0.62rem, 0.8vw, 0.78rem);
  letter-spacing: 0.22em;
}

.blog__empty {
  margin: 0;
  padding: 2rem clamp(0.85rem, 2vw, 1.6rem);
  letter-spacing: 0.2em;
}

/* ---------- a year ---------- */

.year {
  display: grid;
  grid-template-columns: clamp(4rem, 9vw, 8rem) 1fr;
  border-bottom: 1px solid var(--page-ink);
}

.year__label {
  padding: 1rem clamp(0.85rem, 2vw, 1.6rem);
  border-right: 1px solid var(--page-ink);
  font-size: clamp(0.7rem, 0.9vw, 0.85rem);
  font-weight: 700;
  letter-spacing: 0.15em;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.list li + li {
  border-top: 1px solid var(--page-ink);
}

/* ---------- a post row: hover inverts it ---------- */

.row {
  display: grid;
  grid-template-columns: 7.5em 1fr auto;
  align-items: baseline;
  gap: clamp(0.8rem, 2.4vw, 2.4rem);
  padding: clamp(0.9rem, 2.2vh, 1.4rem) clamp(0.85rem, 2vw, 1.6rem);
  color: var(--page-ink);
  text-decoration: none;
}

.row:hover,
.row:focus-visible {
  background: var(--color-pure-black);
  color: var(--page-bg);
}

.row__date,
.row__time {
  font-size: clamp(0.62rem, 0.8vw, 0.78rem);
  letter-spacing: 0.12em;
}

.row__main {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}

.row__title {
  font-size: clamp(1.05rem, 2.2vw, 1.9rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.04em;
  text-transform: uppercase;
}

.row__draft {
  margin-left: 0.8em;
  padding: 0.1em 0.4em;
  border: 1px solid currentColor;
  font-size: 0.4em;
  font-style: normal;
  letter-spacing: 0.2em;
  vertical-align: middle;
}

.row__summary {
  max-width: 70ch;
  font-size: clamp(0.72rem, 0.9vw, 0.86rem);
  line-height: 1.55;
}

@media (max-width: 700px) {
  .year { grid-template-columns: 1fr; }
  .year__label { border-right: 0; border-bottom: 1px solid var(--page-ink); padding: 0.6rem 1rem; }
  .row { grid-template-columns: 1fr auto; padding: 1rem; }
  .row__date { grid-column: 1; grid-row: 1; }
  .row__time { grid-column: 2; grid-row: 1; }
  .row__main { grid-column: 1 / -1; }
  .row__date, .row__time { font-size: 0.68rem; }
  .row__summary { font-size: 0.8rem; }
}
</style>
