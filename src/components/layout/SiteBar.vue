<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { resume } from '../../data/resume'
import SocialIcon from './SocialIcon.vue'

// One bar for every page, so moving between routes never feels like leaving
// the site. Two cells: the site's own pages (loud) and external profiles
// (quiet, marked ↗) — kept visually distinct so nobody mistakes one for the
// other.
const route = useRoute()
const home = computed(() => route.path === '/')

const pages = [
  { label: 'WORK', to: '/work' },
  { label: 'RESUME', to: '/resume' },
  { label: 'BLOG', to: '/blog' },
]

const links = [
  { label: 'GitHub', icon: 'github', href: resume.social.github },
  { label: 'LinkedIn', icon: 'linkedin', href: resume.social.linkedin },
  { label: 'Instagram', icon: 'instagram', href: resume.social.instagram },
  { label: 'Twitter', icon: 'twitter', href: resume.social.twitter },
] as const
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
        :aria-label="link.label"
        :title="link.label"
      ><SocialIcon :name="link.icon" /></a>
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

/* Same as the icons: equal full-height cells, filled black from the top down
   on hover. The page you are on keeps the 2px underline. */
.bar__pages {
  flex: 1;
  display: grid !important;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  align-items: stretch !important;
  padding: 0 !important;
}

.bar__pages a {
  position: relative;
  display: grid;
  place-items: center;
  padding: 0.75rem 0.5rem;
  isolation: isolate;
  border-bottom: 0;
  font-size: clamp(0.58rem, min(0.95vw, 1.6vh), 0.9rem);
  font-weight: 700;
  letter-spacing: 0.22em;
}

.bar__pages a::before {
  content: '';
  position: absolute;
  /* 1px into the next cell: fractional column widths leave a hairline gap */
  inset: 0 -1px 0 0;
  z-index: -1;
  background: var(--color-pure-black);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 180ms ease-out;
}

.bar__pages a:hover,
.bar__pages a:focus-visible {
  color: var(--page-bg);
}

.bar__pages a:hover::before,
.bar__pages a:focus-visible::before {
  transform: scaleY(1);
}

.bar__pages a:last-child::before,
.bar__links a:last-child::before {
  right: 0;
}

/* The one 2px line in the system: the page you are on. */
.bar__pages a.router-link-active {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
}

.bar__links {
  display: grid !important;
  grid-template-columns: repeat(4, 1fr);
  align-items: stretch !important;   /* .bar > * centres; quarters fill the height */
  align-self: stretch;
  width: clamp(168px, 15vw, 240px);
  padding: 0 !important;
  border-left: 1px solid var(--page-ink);
  font-size: clamp(1.05rem, min(1.4vw, 2.5vh), 1.4rem);
}

.bar__links a {
  position: relative;
  display: grid;
  place-items: center;
  border-bottom: 0;
  isolation: isolate;
}

.bar__links a::before {
  content: '';
  position: absolute;
  /* 1px into the next cell: fractional column widths leave a hairline gap */
  inset: 0 -1px 0 0;
  z-index: -1;
  background: var(--color-pure-black);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 180ms ease-out;
}

.bar__links a:hover,
.bar__links a:focus-visible {
  color: var(--page-bg);
  --knock: var(--color-pure-black);
}

.bar__links a:hover::before,
.bar__links a:focus-visible::before {
  transform: scaleY(1);
}

@media (prefers-reduced-motion: reduce) {
  .bar__links a::before,
  .bar__pages a::before { transition: none; }
}

@media (max-width: 900px) {
  .bar {
    flex-wrap: wrap;
  }

  .bar__links {
    flex-basis: 100%;
    width: 100%;
    border-left: 0;
    border-top: 1px solid var(--page-ink);
  }
}

@media (max-width: 700px) {
  .bar__home,
  .bar__pages a {
    font-size: 0.75rem;
  }

  .bar__links {
    width: 100%;
    font-size: 1.35rem;
  }

  .bar__links a {
    padding: 0.8rem 0;
  }
}
</style>
