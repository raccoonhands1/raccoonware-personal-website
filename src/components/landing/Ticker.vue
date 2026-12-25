<script setup lang="ts">
import { computed } from 'vue'
import RiveCanvas from '../rive/RiveCanvas.vue'

const props = withDefaults(defineProps<{
  /** Chunks are joined with slash runs, then repeated to fill the rail. */
  items: string[]
  duration?: number
  reverse?: boolean
  /** Run the rail top-to-bottom instead of left-to-right. */
  vertical?: boolean
  /** Separate chunks with a little walking cat (public/cat-walk.riv)
   *  instead of slash runs. */
  cats?: boolean
}>(), {
  duration: 38,
  reverse: false,
  vertical: false,
  cats: false,
})

const line = computed(() => props.items.join('  //////////////  '))
const run = computed(() => `${line.value}  //////////////  `)
</script>

<template>
  <div class="ticker" :class="{ 'ticker--v': vertical, 'ticker--cats': cats }">
    <span class="ticker__cap">{{ reverse ? '◂' : '▸' }}</span>
    <div class="ticker__viewport">
      <div
        class="ticker__track"
        :class="{ 'ticker__track--reverse': reverse }"
        :style="{ animationDuration: `${duration}s` }"
      >
        <!-- Two copies so the translate can loop seamlessly at -50%. -->
        <template v-if="cats">
          <span v-for="copy in 2" :key="copy" class="ticker__run">
            <template v-for="item in items" :key="item">
              <span>{{ item }}</span>
              <RiveCanvas class="ticker__cat" src="/cat-walk.riv" fit="Contain" alignment="Center" />
            </template>
          </span>
        </template>
        <template v-else>
          <span class="ticker__run">{{ run }}</span>
          <span class="ticker__run">{{ run }}</span>
        </template>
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
  display: inline-flex;
  align-items: center;
}

/* Walking-cat separator. The rail clips overflow, so a ticker with cats
   gets a little more height and the cat fits inside it whole. */
.ticker--cats {
  padding-block: 0.15rem;
}

.ticker__cat {
  display: inline-block;
  width: 2.95em !important;
  height: 2.45em !important;
  margin: 0 1.1em;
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
</style>
