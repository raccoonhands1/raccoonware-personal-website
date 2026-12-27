<script setup lang="ts">
// The blog's own top bar: just the cat mark, home, in a cell on the right.
// Same band, hairline and top-down hover fill as the site bar.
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
  </header>
</template>

<style scoped>
.bbar {
  display: flex;
  justify-content: flex-end;
  border-bottom: 1px solid var(--page-ink);
}

.bbar__home {
  position: relative;
  display: grid;
  place-items: center;
  width: clamp(3.4rem, 5vw, 4.6rem);
  height: clamp(2.8rem, 4.4vh, 3.2rem);
  border-left: 1px solid var(--page-ink);
  color: var(--color-pure-black);
}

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
.bbar__home:focus-visible .bbar__fill {
  clip-path: inset(0);
}

@media (prefers-reduced-motion: reduce) {
  .bbar__fill { transition: none; }
}
</style>
