<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { resume } from '../../data/resume'

// One bar for every page, so moving between routes never feels like leaving
// the site. Two cells: the site's own pages (loud) and external profiles
// (quiet, marked ↗) — kept visually distinct so nobody mistakes one for the
// other.
const route = useRoute()
const home = computed(() => route.path === '/')

const pages = [
  { label: 'RESUME', to: '/resume' },
  { label: 'BLOG', to: '/blog' },
  { label: 'SPACE', to: '/space' },
]

const links = [
  { label: 'GITHUB', href: resume.social.github },
  { label: 'LINKEDIN', href: resume.social.linkedin },
  { label: 'INSTAGRAM', href: resume.social.instagram },
  { label: 'TWITTER', href: resume.social.twitter },
]
</script>

<template>
  <header class="bar">
    <RouterLink v-if="!home" to="/" class="bar__home">← CLAYTON CRUSE</RouterLink>

    <nav class="bar__pages" aria-label="Pages">
      <RouterLink v-for="page in pages" :key="page.to" :to="page.to">
        {{ page.label }}
      </RouterLink>
    </nav>

    <nav class="bar__links" aria-label="Elsewhere">
      <a
        v-for="link in links"
        :key="link.href"
        :href="link.href"
        target="_blank"
        rel="noreferrer"
      >{{ link.label }}<span aria-hidden="true"> ↗</span></a>
    </nav>
  </header>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: stretch;
  font-family: var(--font-mono);
  color: var(--page-ink);
  border-bottom: 1px solid var(--page-ink);
}

.bar > * {
  display: flex;
  align-items: center;
  padding: 0.75rem clamp(0.85rem, 2vw, 1.6rem);
}

.bar a {
  color: var(--page-ink);
  text-decoration: none;
  border-bottom: 1px solid transparent;
}

.bar__home {
  font-size: clamp(0.58rem, min(0.95vw, 1.6vh), 0.9rem);
  font-weight: 800;
  letter-spacing: 0.08em;
  border-right: 1px solid var(--page-ink);
  /* The cell's own border-bottom would double the bar's rule. */
  border-bottom: 0 !important;
}

.bar__pages {
  flex: 1;
  gap: clamp(1.25rem, 4vw, 3.5rem);
  flex-wrap: wrap;
}

.bar__pages a {
  font-size: clamp(0.58rem, min(0.95vw, 1.6vh), 0.9rem);
  font-weight: 700;
  letter-spacing: 0.22em;
  padding-bottom: 2px;
  border-bottom-width: 2px;
}

/* The one 2px line in the system: the page you are on. */
.bar__pages a.router-link-active,
.bar__pages a:hover,
.bar__pages a:focus-visible {
  border-bottom-color: var(--page-ink);
}

.bar__links {
  flex-wrap: wrap;
  gap: 0.2rem clamp(0.8rem, 1.6vw, 1.6rem);
  border-left: 1px solid var(--page-ink);
  font-size: clamp(0.45rem, min(0.6vw, 1.1vh), 0.6rem);
  letter-spacing: 0.16em;
}

.bar__links a:hover,
.bar__links a:focus-visible {
  border-bottom-color: var(--page-ink);
}

@media (max-width: 900px) {
  .bar {
    flex-wrap: wrap;
  }

  .bar__links {
    flex-basis: 100%;
    flex-wrap: wrap;
    border-left: 0;
    border-top: 1px solid var(--page-ink);
  }
}
</style>
