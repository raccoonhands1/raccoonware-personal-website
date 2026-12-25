<script setup lang="ts">
import PageShell from '../layout/PageShell.vue'
import Footer from './Footer.vue'
import Hero from './Hero.vue'
import TransitionOverlay from './TransitionOverlay.vue'
import Work from './Work.vue'
</script>

<template>
  <PageShell>
    <Hero />
    <Work />
    <Footer />
    <!-- Plays over every section. Inert until /transition.riv exists. -->
    <template #overlay>
      <TransitionOverlay />
    </template>
  </PageShell>
</template>
