<script setup lang="ts">
import { resume } from '../../data/resume'
import SocialIcon from '../layout/SocialIcon.vue'

/** on a post page: show the way back to the list */
defineProps<{ back?: boolean }>()

// The blog's own top bar: the cat mark (home) on the left, the social icons
// on the right. Same band, hairlines and top-down hover fill as the site bar.
const links = [
  { label: 'GitHub', icon: 'github', href: resume.social.github },
  { label: 'LinkedIn', icon: 'linkedin', href: resume.social.linkedin },
  { label: 'Instagram', icon: 'instagram', href: resume.social.instagram },
  { label: 'Twitter', icon: 'twitter', href: resume.social.twitter },
] as const
const CAT = 'M3.2 4.6 C6.6 5.4 9.2 7.2 11 9.4 C14.2 8.8 17.8 8.8 21 9.4 C22.8 7.2 25.4 5.4 28.8 4.6 C29.4 9 29.4 14.5 29.2 19.4 C28.9 25.4 23.4 29.3 16 29.3 C8.6 29.3 3.1 25.4 2.8 19.4 C2.6 14.5 2.6 9 3.2 4.6 Z M6.3 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z M17.9 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z'
</script>

<template>
  <header class="bbar">
    <RouterLink to="/" class="bbar__home" aria-label="Home" title="Home">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" :d="CAT" /></svg>
      <span class="bbar__fill" aria-hidden="true">
        <svg viewBox="0 0 32 32"><path fill-rule="evenodd" :d="CAT" /></svg>
      </span>
    </RouterLink>

    <RouterLink v-if="back" to="/blog" class="bbar__back">
      ← ALL POSTS
      <span class="bbar__fill" aria-hidden="true">← ALL POSTS</span>
    </RouterLink>

    <nav class="bbar__links" aria-label="Elsewhere">
      <a
        v-for="link in links"
        :key="link.href"
        :href="link.href"
        target="_blank"
        rel="noreferrer"
        :aria-label="link.label"
        :title="link.label"
      ><SocialIcon :name="link.icon" /><span class="bbar__fill" aria-hidden="true"><SocialIcon :name="link.icon" /></span></a>
    </nav>
  </header>
</template>

<style scoped>
.bbar {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid var(--page-ink);
}

.bbar__home {
  position: relative;
  display: grid;
  place-items: center;
  width: clamp(3.4rem, 5vw, 4.6rem);
  height: clamp(2.8rem, 4.4vh, 3.2rem);
  border-right: 1px solid var(--page-ink);
  color: var(--color-pure-black);
}

.bbar__back {
  position: relative;
  display: grid;
  place-items: center;
  padding: 0 clamp(1rem, 2vw, 1.6rem);
  margin-right: auto;
  border-right: 1px solid var(--page-ink);
  color: var(--page-ink);
  text-decoration: none;
  font-size: clamp(0.62rem, min(0.95vw, 1.6vh), 0.9rem);
  font-weight: 400;
  letter-spacing: 0.22em;
}

.bbar__back:hover .bbar__fill,
.bbar__back:focus-visible .bbar__fill {
  clip-path: inset(0);
}

.bbar__links {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  width: clamp(168px, 15vw, 240px);
  border-left: 1px solid var(--page-ink);
  font-size: clamp(1.05rem, min(1.4vw, 2.5vh), 1.4rem);
}

.bbar__links a {
  position: relative;
  display: grid;
  place-items: center;
  color: var(--page-ink);
}

.bbar__links .bbar__fill {
  --knock: var(--color-pure-black);
  box-shadow: 1px 0 0 var(--color-pure-black);   /* no hairline between cells */
}

.bbar__links a:last-child .bbar__fill { box-shadow: none; }

.bbar__home svg {
  width: 1.6rem;
  height: 1.6rem;
  fill: currentColor;
}

/* red-on-black copy uncovered from the top down, like the site bar */
.bbar__fill {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: var(--color-pure-black);
  color: var(--page-bg);
  clip-path: inset(0 0 100% 0);
  transition: clip-path 180ms ease-out;
}

.bbar__home:hover .bbar__fill,
.bbar__home:focus-visible .bbar__fill,
.bbar__links a:hover .bbar__fill,
.bbar__links a:focus-visible .bbar__fill {
  clip-path: inset(0);
}

@media (prefers-reduced-motion: reduce) {
  .bbar__fill { transition: none; }
}

@media (max-width: 700px) {
  .bbar__links { width: 60vw; font-size: 1.3rem; }
}
</style>
