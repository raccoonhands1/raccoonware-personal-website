<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PageShell from '../layout/PageShell.vue'
import SiteBar from '../layout/SiteBar.vue'
import RiveCanvas from '../rive/RiveCanvas.vue'
import { WORK } from '../../data/work'

// Prototype: one project at a time on a "screen", a cat sitting in front of it
// with its back to us, like a cat watching TV. The arrows sit either side of
// the cat at paw height; pressing one makes the cat swipe at it.
const index = ref(0)
const dir = ref<'left' | 'right'>('right')
const project = computed(() => WORK[index.value]!)
const pad = (n: number) => String(n).padStart(2, '0')

const cat = ref<InstanceType<typeof RiveCanvas> | null>(null)

function go(to: number, side: 'left' | 'right') {
  dir.value = side
  index.value = (to + WORK.length) % WORK.length
  cat.value?.input(side)?.fire()
}
const prev = () => go(index.value - 1, 'left')
const next = () => go(index.value + 1, 'right')
const pick = (i: number) => i !== index.value && go(i, i < index.value ? 'left' : 'right')

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft') prev()
  else if (e.key === 'ArrowRight') next()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <PageShell>
    <SiteBar />
    <div class="dark-zone wk">
      <header class="wk__head">
        <h1>SELECTED WORK</h1>
        <span class="wk__count">{{ pad(index + 1) }} / {{ pad(WORK.length) }}</span>
      </header>

      <div class="stage">
        <!-- the screen the cat is watching -->
        <div class="screen">
          <Transition :name="`ch-${dir}`" mode="out-in">
            <article :key="project.title" class="show">
              <div class="show__text">
                <span class="show__no">CH {{ pad(index + 1) }} * {{ project.status }}</span>
                <h2>{{ project.title }}</h2>
                <p>{{ project.line }}</p>
                <dl class="show__specs">
                  <div v-for="[k, v] in project.specs" :key="k">
                    <dt>{{ k }}</dt>
                    <dd>{{ v }}</dd>
                  </div>
                </dl>
                <a v-if="project.href" class="show__link" :href="project.href" target="_blank" rel="noopener">VISIT ↗</a>
              </div>
              <div class="show__visual" aria-hidden="true">
                <span>VISUAL PENDING</span>
                <div class="stamp">
                  <strong>{{ project.stamp[0] }}</strong>
                  <small>{{ project.stamp[1] }}</small>
                </div>
              </div>
            </article>
          </Transition>
        </div>

        <!-- the cat and the arrows it swipes at -->
        <div class="watcher">
          <RiveCanvas
            ref="cat"
            class="watcher__cat"
            src="/cat-swipe.riv"
            state-machine="cat"
            fit="Contain"
          />
          <button class="arrow arrow--l" type="button" aria-label="Previous project" @click="prev">←</button>
          <button class="arrow arrow--r" type="button" aria-label="Next project" @click="next">→</button>
        </div>
        <div class="table" aria-hidden="true" />
      </div>

      <nav class="guide" aria-label="Projects">
        <button
          v-for="(p, i) in WORK"
          :key="p.title"
          type="button"
          :class="{ on: i === index }"
          @click="pick(i)"
        >
          <span>{{ pad(i + 1) }}</span>{{ p.title.toUpperCase() }}
        </button>
      </nav>
    </div>
  </PageShell>
</template>

<style scoped>
.wk {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  min-height: calc(100dvh - 68px);
  display: flex;
  flex-direction: column;
}

.wk__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(0.9rem, 2.5vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
}

.wk__head h1 {
  margin: 0;
  font-size: clamp(1.1rem, 3.4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--page-ink-strong);
}

.wk__count {
  font-size: clamp(0.6rem, 0.9vw, 0.85rem);
  letter-spacing: 0.2em;
}

/* ---------- stage: screen, cat, table ---------- */

.stage {
  --cat: clamp(220px, 22vw, 320px);
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: clamp(1.5rem, 4vh, 3rem) clamp(0.85rem, 4vw, 4rem) 0;
}

.screen {
  position: relative;
  width: min(100%, 1040px, calc((100dvh - 430px) * 1.88));
  aspect-ratio: 16 / 8.5;
  border: 3px solid var(--color-red);
  outline: 1px solid var(--color-red);
  outline-offset: 5px;
  overflow: hidden;
}

.show {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.show__text {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  padding: clamp(1rem, 2.4vw, 2rem);
  border-right: 1px solid var(--color-red);
}

.show__no {
  font-size: 0.62rem;
  letter-spacing: 0.25em;
}

.show h2 {
  margin: 0;
  font-size: clamp(1.8rem, 4.6vw, 4rem);
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 0.95;
  color: var(--page-ink-strong);
}

.show p {
  margin: 0;
  max-width: 40ch;
  font-size: clamp(0.66rem, 0.95vw, 0.9rem);
  line-height: 1.65;
}

.show__specs {
  margin: auto 0 0;
}

.show__specs div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.35rem 0;
  border-bottom: 1px solid var(--color-red);
  font-size: clamp(0.56rem, 0.75vw, 0.7rem);
  letter-spacing: 0.14em;
}

.show__specs dd { margin: 0; font-weight: 700; text-align: right; }

.show__link {
  align-self: flex-start;
  padding: 0.35rem 0.6rem;
  border: 1px solid var(--color-red);
  color: var(--color-red);
  text-decoration: none;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.show__link:hover { background: var(--color-red); color: var(--color-black); }

.show__visual {
  position: relative;
  display: grid;
  place-items: center;
  background: repeating-linear-gradient(
    -45deg,
    transparent 0 9px,
    color-mix(in srgb, var(--color-red) 28%, transparent) 9px 10px
  );
}

.show__visual > span {
  padding: 0.25rem 0.5rem;
  background: var(--page-bg);
  border: 1px solid var(--color-red);
  font-size: 0.6rem;
  letter-spacing: 0.25em;
}

.stamp {
  position: absolute;
  top: clamp(0.8rem, 2vw, 1.6rem);
  right: clamp(0.8rem, 2vw, 1.6rem);
  display: grid;
  justify-items: center;
  gap: 0.15rem;
  padding: 0.5rem 0.8rem;
  border: 3px double var(--color-red);
  outline: 2px solid var(--color-red);
  outline-offset: 3px;
  background: var(--page-bg);
  transform: rotate(-8deg);
}

.stamp strong { font-size: clamp(0.8rem, 1.3vw, 1.15rem); font-weight: 800; letter-spacing: 0.04em; }
.stamp small { font-size: 0.55rem; letter-spacing: 0.18em; }

/* channel change: slide the way the cat swiped */
.ch-right-enter-active, .ch-right-leave-active,
.ch-left-enter-active, .ch-left-leave-active {
  transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 160ms linear;
}
.ch-right-enter-from, .ch-left-leave-to { transform: translateX(6%); opacity: 0; }
.ch-right-leave-to, .ch-left-enter-from { transform: translateX(-6%); opacity: 0; }

/* the cat sits on the table in front of the screen, overlapping its edge */
.watcher {
  position: relative;
  z-index: 2;
  width: var(--cat);
  aspect-ratio: 1;
  margin-top: calc(var(--cat) * -0.5);
}

.watcher__cat {
  position: absolute;
  inset: 0;
}

/* at paw height, where the swipe lands */
.arrow {
  position: absolute;
  top: 55%;
  width: clamp(40px, 4vw, 56px);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  padding: 0;
  border: 3px solid var(--color-red);
  outline: 1px solid var(--color-red);
  outline-offset: 3px;
  background: var(--page-bg);
  color: var(--color-red);
  font: 800 clamp(1rem, 1.8vw, 1.5rem) / 1 var(--font-mono);
  cursor: pointer;
  transform: translate(-50%, -50%);
}

.arrow--l { left: 6%; }
.arrow--r { left: 94%; }

.arrow:hover,
.arrow:focus-visible {
  background: var(--color-red);
  color: var(--color-black);
}

.arrow:active { transform: translate(-50%, -50%) scale(0.92); }

.table {
  align-self: stretch;
  margin-top: calc(var(--cat) * -0.07);
  border-top: 3px solid var(--color-red);
}

/* ---------- channel guide ---------- */

.guide {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-top: 1px solid var(--page-ink);
}

.guide button {
  padding: 0.9rem clamp(0.6rem, 1.6vw, 1.2rem);
  border: 0;
  border-right: 1px solid var(--page-ink);
  background: none;
  color: var(--page-ink);
  font: 700 clamp(0.56rem, 0.8vw, 0.75rem) / 1 var(--font-mono);
  letter-spacing: 0.18em;
  text-align: left;
  cursor: pointer;
}

.guide button:last-child { border-right: 0; }
.guide button span { margin-right: 0.8em; font-weight: 400; }
.guide button.on,
.guide button:hover { background: var(--color-red); color: var(--color-black); }

@media (max-width: 760px) {
  .screen { aspect-ratio: auto; min-height: 30rem; }
  .show { position: relative; grid-template-columns: 1fr; }
  .show__text { border-right: 0; border-bottom: 1px solid var(--color-red); padding-bottom: 5rem; }
  .show__visual { min-height: 10rem; }
  .guide { grid-template-columns: 1fr 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .ch-right-enter-active, .ch-right-leave-active,
  .ch-left-enter-active, .ch-left-leave-active { transition: none; }
}
</style>
