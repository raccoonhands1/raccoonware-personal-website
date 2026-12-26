<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  /** Chunks are joined with slash runs, then repeated to fill the rail. */
  items: string[]
  duration?: number
  reverse?: boolean
  /** Run the rail top-to-bottom instead of left-to-right. */
  vertical?: boolean
}>(), {
  duration: 38,
  reverse: false,
  vertical: false,
})

const line = computed(() => props.items.join('  //////////////  '))
const run = computed(() => `${line.value}  //////////////  `)
</script>

<template>
  <div class="ticker" :class="{ 'ticker--v': vertical,}">
    <span class="ticker__cap">{{ reverse ? '◂' : '▸' }}</span>
    <div class="ticker__viewport">
      <div
        class="ticker__track"
        :class="{ 'ticker__track--reverse': reverse }"
        :style="{ animationDuration: `${duration}s` }"
      >
        <!-- Two copies so the translate can loop seamlessly at -50%. -->
        <span class="ticker__run">{{ run }}</span>
        <span class="ticker__run">{{ run }}</span>
      </div>
    </div>
    <span class="ticker__cap">{{ reverse ? '▸' : '◂' }}</span>
  </div>
</template>

<style scoped>
.ticker {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.3rem 0.6rem;
  border-block: 1px solid var(--page-ink);
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: clamp(0.5rem, 0.72vw, 0.72rem);
  letter-spacing: 0.08em;
  color: var(--page-ink);
}

.ticker__cap {
  flex: none;
  font-size: 0.7em;
  line-height: 1;
}

.ticker__viewport {
  flex: 1;
  /* Both axes must be allowed to collapse, or the max-content track below
     dictates the rail's size instead of the other way round. */
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.ticker__track {
  display: flex;
  width: max-content;
  animation: ticker-scroll linear infinite;
}

.ticker__track--reverse {
  animation-direction: reverse;
}

.ticker__run {
  white-space: pre;
}

@keyframes ticker-scroll {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-50%, 0, 0); }
}

/* ---------- vertical rail ---------- */

.ticker--v {
  flex-direction: column;
  padding: 0.6rem 0.28rem;
  border-block: 0;
  border-inline: 1px solid var(--page-ink);
  height: 100%;
  min-height: 0;
}

.ticker--v .ticker__cap {
  transform: rotate(90deg);
}

.ticker--v .ticker__track {
  flex-direction: column;
  width: auto;
  height: max-content;
  animation-name: ticker-scroll-v;
}

.ticker--v .ticker__run {
  writing-mode: vertical-rl;
  text-orientation: mixed;
}

@keyframes ticker-scroll-v {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(0, -50%, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .ticker__track {
    animation: none;
  }
}

@media (max-width: 700px) {
  .ticker {
    font-size: 0.66rem;
  }
}
</style>
