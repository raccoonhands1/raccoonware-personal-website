<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import CustomCursor from './CustomCursor.vue'
import Footer from './Footer.vue'
import Hero from './Hero.vue'
import TransitionOverlay from './TransitionOverlay.vue'
import Work from './Work.vue'

// The document scrolls, so the frame wraps the whole page rather than the
// viewport — its top band shows at the top of the document and its bottom
// band after the last section. The class only hides cs16.css's olive
// scrollbar; it does not lock scrolling.
onMounted(() => document.documentElement.classList.add('landing-page'))
onBeforeUnmount(() => document.documentElement.classList.remove('landing-page'))
</script>

<template>
  <main class="landing">
    <!-- Everything on the page sits inside this frame. -->
    <div class="landing__frame">
      <Hero />
      <Work />
      <Footer />
    </div>
    <!-- Plays over every section. Inert until /transition.riv exists. -->
    <TransitionOverlay />
    <CustomCursor />
  </main>
</template>

<style scoped>
.landing {
  width: 100%;
  /* At least a screen, but grows with the content so the black band ends up
     above the first section and below the last one. */
  min-height: 100vh;
  min-height: 100dvh;
  padding: var(--frame-gutter);
  background: var(--color-black);
  /* No overflow here: overflow-x:hidden would compute overflow-y to auto and
     quietly make this the scroll container instead of the document. */
}

.landing__frame {
  position: relative;
  /* Fills the screen when the page is short; otherwise as tall as the page. */
  min-height: calc(100dvh - var(--frame-gutter) * 2);
  background: var(--page-bg);
  transition: background-color 320ms linear;
}
</style>
