<script setup lang="ts">
// Monochrome social icons; they take the text colour (currentColor).
defineProps<{ name: 'github' | 'linkedin' | 'instagram' | 'twitter' }>()
</script>

<template>
  <svg class="social-icon" viewBox="0 0 16 16" aria-hidden="true">
    <!-- GitHub mark (Octicons, MIT) -->
    <path
      v-if="name === 'github'"
      fill="currentColor"
      d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
    />
    <!-- LinkedIn: the "in" in a rounded square -->
    <g v-else-if="name === 'linkedin'">
      <rect x="0.5" y="0.5" width="15" height="15" rx="2.4" fill="currentColor" />
      <g class="social-icon__knock">
        <rect x="3" y="6.2" width="2.2" height="6.8" />
        <circle cx="4.1" cy="4" r="1.3" />
        <path d="M6.9 6.2h2.1v1c.4-.7 1.2-1.2 2.3-1.2 2 0 2.7 1.3 2.7 3.2V13h-2.2V9.6c0-.9-.2-1.7-1.1-1.7-1 0-1.6.7-1.6 1.8V13H6.9z" />
      </g>
    </g>
    <!-- Instagram: rounded square, lens and flash -->
    <g v-else-if="name === 'instagram'" fill="none" stroke="currentColor" stroke-width="1.6">
      <rect x="1.3" y="1.3" width="13.4" height="13.4" rx="3.8" />
      <circle cx="8" cy="8" r="3.1" />
      <circle cx="11.9" cy="4.1" r="0.6" fill="currentColor" stroke="none" />
    </g>
    <!-- X (Twitter): the X mark -->
    <path
      v-else
      fill="currentColor"
      d="M12.2 1h2.3L9.5 6.8 15.4 15h-4.6L7.2 10.1 3 15H.7l5.4-6.2L.4 1h4.7l3.3 4.5L12.2 1zm-.8 12.6h1.3L4.6 2.3H3.2l8.2 11.3z"
    />
  </svg>
</template>

<style scoped>
.social-icon {
  display: block;
  width: 1em;
  height: 1em;
}

/* cut-outs inside a filled icon show the background */
.social-icon__knock {
  fill: var(--knock, var(--page-bg, #000));
}
</style>
