<script setup lang="ts">
import PageShell from '../layout/PageShell.vue'
import Awards from './Awards.vue'
import Footer from './Footer.vue'
import Hero from './Hero.vue'
import Work from './Work.vue'

// The hero is in the primary colour; everything below it is the dark page.
// No transition between them: a hard cut where the hero ends.
</script>

<template>
  <PageShell>
    <Hero />
    <div class="dark-zone">
      <Awards />
      <Work />
      <Footer />
    </div>
  </PageShell>
</template>
