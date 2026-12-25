<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import CustomCursor from '../landing/CustomCursor.vue'

// The outer black border and red field every page sits in, plus the brand
// cursor. The document scrolls, so the frame wraps the whole page rather
// than the viewport. The html class only hides the native scrollbar so it
// doesn't break the frame; it does not lock scrolling.
onMounted(() => document.documentElement.classList.add('landing-page'))
onBeforeUnmount(() => document.documentElement.classList.remove('landing-page'))
</script>

<template>
  <main class="landing">
    <div class="landing__frame">
      <slot />
    </div>
    <slot name="overlay" />
    <CustomCursor />
  </main>
</template>

<style scoped>
.landing {
  /* border-box, or width:100% plus the gutter padding overflows the screen
     and the right-hand border gets clipped off. */
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  padding: var(--frame-gutter);
  background: var(--color-black);
  /* No overflow here: overflow-x:hidden would compute overflow-y to auto and
     quietly make this the scroll container instead of the document. */
}

.landing__frame {
  position: relative;
  min-height: calc(100dvh - var(--frame-gutter) * 2);
  background: var(--page-bg);
  /* No transition: the dark theme flips under the scroll bolt's full cover,
     and a fade would flash red as the bolt steps aside. */
}
</style>
