<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Selected Work as a pile of shipping boxes — cats sit in boxes, projects ship
// in them. Every fact here comes from resume.ts; nothing is invented.
interface Box {
  title: string
  line: string
  specs: [string, string][]
  stamp: [string, string]   // [big, small]
  status: string
  href?: string
  cat?: boolean             // the cat sits in this one
}

const BOXES: Box[] = [
  {
    title: 'NeuralNurse',
    line: 'Real-time face recognition you wear, so a patient with dementia knows who they are looking at.',
    specs: [['CREW', '4'], ['BUILT IN', '9 HRS'], ['HARDWARE', 'HEAD CAM + RASPBERRY PI']],
    stamp: ['2ND PLACE', 'BERKELEY HACKATHON'],
    status: 'DEMOED',
    cat: true,
  },
  {
    title: 'Catchup',
    line: 'A research feed for companies. AI agents filter new papers down to the ones that affect you.',
    specs: [['BACKEND', 'MULTI-AGENT'], ['PROD', 'IN DEVELOPMENT']],
    stamp: ['GROQ + MULTION', 'AGENTS THAT WORK 2.0'],
    status: 'IN TRANSIT',
    href: 'https://trycatchup.vercel.app/',
  },
  {
    title: 'Neurofocus',
    line: 'An EEG focus tracker. I built the software side, implementing signal-analysis research papers.',
    specs: [['TYPE', 'HARDWARE + SOFTWARE'], ['NOW', 'RUN BY DE ANZA STUDENTS']],
    stamp: ['IN THE PRESS', 'DE ANZA + FOOTHILL'],
    status: 'HANDED OFF',
  },
  {
    title: 'VibeCut',
    line: 'A large-scale build, made with three other engineers.',
    specs: [['CREW', '4']],
    stamp: ['IN THE PRESS', 'DE ANZA + FOOTHILL'],
    status: 'SHIPPED',
  },
]

// A barcode that is stable per title: bar widths from the character codes.
function bars(title: string) {
  const out: { x: number; w: number }[] = []
  let x = 0
  for (const ch of (title + title).toUpperCase()) {
    const c = ch.charCodeAt(0)
    const w = 1 + (c % 3)
    out.push({ x, w })
    x += w + 1 + ((c >> 2) % 2)
  }
  return { bars: out, width: x }
}

const boxes = BOXES.map((b, i) => ({
  ...b,
  no: String(i + 1).padStart(2, '0'),
  code: bars(b.title),
}))

// Boxes drop onto the pile once, when the section first comes into view.
const root = ref<HTMLElement | null>(null)
const landed = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    landed.value = true
    return
  }
  observer = new IntersectionObserver(([e]) => {
    if (e?.isIntersecting) {
      landed.value = true
      observer?.disconnect()
    }
  }, { threshold: 0.15 })
  if (root.value) observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section class="work">
    <header class="work__head">
      <h2>SELECTED WORK</h2>
      <span class="work__count">{{ boxes.length }} BOXES * HANDLE WITH CARE</span>
    </header>

    <ol ref="root" class="pile" :class="{ 'pile--landed': landed }">
      <li
        v-for="(box, i) in boxes"
        :key="box.title"
        class="box"
        :class="`box--${i + 1}`"
        :style="{ '--i': i }"
      >
        <!-- open flaps; the cat sits between them -->
        <svg class="box__flaps" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M3,58 L197,58 L176,6 L-12,14 Z" />
          <path d="M203,58 L397,58 L412,14 L224,6 Z" />
        </svg>
        <svg v-if="box.cat" class="box__cat" viewBox="0 0 32 32" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M3.2 4.6 C6.6 5.4 9.2 7.2 11 9.4 C14.2 8.8 17.8 8.8 21 9.4 C22.8 7.2 25.4 5.4 28.8 4.6 C29.4 9 29.4 14.5 29.2 19.4 C28.9 25.4 23.4 29.3 16 29.3 C8.6 29.3 3.1 25.4 2.8 19.4 C2.6 14.5 2.6 9 3.2 4.6 Z M6.3 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z M17.9 18.4 a3.9 3.9 0 1 0 7.8 0 a3.9 3.9 0 1 0 -7.8 0 Z"
          />
        </svg>
        <span v-if="box.cat" class="box__paws" aria-hidden="true"><i /><i /></span>

        <article class="box__body">
          <div class="box__tape" aria-hidden="true">THIS SIDE UP * {{ box.status }} * THIS SIDE UP</div>

          <div class="box__window" aria-hidden="true">
            <span>CONTENTS: {{ box.title.toUpperCase() }}</span>
          </div>

          <div class="stamp" :class="{ 'stamp--wide': box.stamp[0].length > 10 }">
            <strong>{{ box.stamp[0] }}</strong>
            <small>{{ box.stamp[1] }}</small>
          </div>

          <div class="label">
            <div class="label__top">
              <span>BOX {{ box.no }} / {{ String(boxes.length).padStart(2, '0') }}</span>
              <svg class="label__code" :viewBox="`0 0 ${box.code.width} 10`" preserveAspectRatio="none" aria-hidden="true">
                <rect v-for="(b, k) in box.code.bars" :key="k" :x="b.x" :width="b.w" y="0" height="10" />
              </svg>
            </div>
            <h3>{{ box.title }}</h3>
            <p>{{ box.line }}</p>
          </div>

          <dl class="specs">
            <div v-for="[k, v] in box.specs" :key="k">
              <dt>{{ k }}</dt>
              <dd>{{ v }}</dd>
            </div>
            <div>
              <dt>STATUS</dt>
              <dd>{{ box.status }}</dd>
            </div>
          </dl>

          <a v-if="box.href" class="box__link" :href="box.href" target="_blank" rel="noopener">OPEN THE BOX ↗</a>
        </article>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.work {
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
  border-top: 1px solid var(--page-ink);
}

.work__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(0.9rem, 2.5vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
  border-bottom: 1px solid var(--page-ink);
}

.work__head h2 {
  margin: 0;
  font-size: clamp(1.1rem, 3.4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--page-ink-strong);
}

.work__count {
  font-size: clamp(0.5rem, 0.72vw, 0.7rem);
  letter-spacing: 0.2em;
}

/* ---------- the pile: uneven on purpose ---------- */

.pile {
  list-style: none;
  margin: 0;
  padding: clamp(3rem, 9vw, 7rem) clamp(0.85rem, 4vw, 4rem) clamp(2rem, 6vw, 5rem);
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: clamp(1rem, 3vw, 3rem);
  row-gap: clamp(4rem, 8vw, 6.5rem);
  align-items: start;
}

.box {
  --tilt: 0deg;
  position: relative;
  transform: rotate(var(--tilt));
  transition: transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.box--1 { grid-column: 1 / span 7; --tilt: -0.8deg; }
.box--2 { grid-column: 8 / span 5; --tilt: 1.1deg; margin-top: clamp(3rem, 8vw, 7rem); }
.box--3 { grid-column: 2 / span 5; --tilt: 0.7deg; }
.box--4 { grid-column: 7 / span 6; --tilt: -1.2deg; margin-top: clamp(1rem, 3vw, 2.5rem); }

.box:hover {
  transform: rotate(0deg) translateY(-6px);
}

/* drop in once */
.pile:not(.pile--landed) .box {
  opacity: 0;
  transform: translateY(-60px) rotate(calc(var(--tilt) * 4));
}

.pile--landed .box {
  transition:
    transform 520ms cubic-bezier(0.34, 1.45, 0.64, 1) calc(var(--i) * 140ms),
    opacity 120ms linear calc(var(--i) * 140ms);
}

.pile--landed .box:hover {
  transition: transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* ---------- flaps + cat ---------- */

.box__flaps {
  position: absolute;
  left: 0;
  bottom: 100%;
  width: 100%;
  height: clamp(28px, 3.4vw, 48px);
  margin-bottom: -3px;
  overflow: visible;
}

.box__flaps path {
  fill: var(--page-bg);
  stroke: var(--color-red);
  stroke-width: 3;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.box__cat {
  position: absolute;
  z-index: -1;
  left: 50%;
  bottom: calc(100% - 4px);
  width: clamp(72px, 9vw, 128px);
  height: auto;
  transform: translate(-50%, 6%);
  transition: transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.box__cat path {
  fill: var(--color-red);
}

.box:hover .box__cat {
  transform: translate(-50%, -8%);
}

.box__paws {
  position: absolute;
  z-index: 1;
  left: 50%;
  top: -6px;
  display: flex;
  gap: clamp(18px, 3vw, 40px);
  transform: translateX(-50%);
}

.box__paws i {
  width: clamp(14px, 1.6vw, 22px);
  height: clamp(10px, 1.1vw, 15px);
  border-radius: 50% 50% 30% 30%;
  background: var(--color-red);
}

/* ---------- box face ---------- */

.box__body {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--page-bg);
  border: 3px solid var(--color-red);
  outline: 1px solid var(--color-red);
  outline-offset: 4px;
}

.box__tape {
  padding: 0.35rem 0.6rem;
  border-bottom: 3px solid var(--color-red);
  overflow: hidden;
  white-space: nowrap;
  text-align: center;
  font-size: 0.6rem;
  letter-spacing: 0.3em;
}

.box__window {
  position: relative;
  aspect-ratio: 16 / 6;
  display: grid;
  place-items: end start;
  padding: 0.6rem;
  border-bottom: 1px solid var(--color-red);
  background: repeating-linear-gradient(
    -45deg,
    transparent 0 9px,
    color-mix(in srgb, var(--color-red) 28%, transparent) 9px 10px
  );
}

.box--1 .box__window { aspect-ratio: 16 / 7; }

.box__window span {
  padding: 0.2rem 0.45rem;
  background: var(--page-bg);
  border: 1px solid var(--color-red);
  font-size: 0.6rem;
  letter-spacing: 0.2em;
}

/* the award, stamped on at an angle */
.stamp {
  position: absolute;
  top: clamp(2.6rem, 5vw, 3.6rem);
  right: clamp(0.6rem, 1.6vw, 1.4rem);
  display: grid;
  justify-items: center;
  gap: 0.15rem;
  padding: 0.5rem 0.8rem;
  border: 3px double var(--color-red);
  outline: 2px solid var(--color-red);
  outline-offset: 3px;
  background: var(--page-bg);
  transform: rotate(-9deg);
  color: var(--color-red);
}

.stamp strong {
  font-size: clamp(0.85rem, 1.5vw, 1.3rem);
  font-weight: 800;
  letter-spacing: 0.04em;
}

.stamp--wide strong {
  font-size: clamp(0.7rem, 1.15vw, 1rem);
}

.stamp small {
  font-size: 0.55rem;
  letter-spacing: 0.18em;
}

/* the shipping label: a solid red sticker */
.label {
  margin: clamp(0.8rem, 1.6vw, 1.3rem);
  margin-bottom: 0;
  padding: clamp(0.7rem, 1.4vw, 1.1rem);
  background: var(--color-red);
  color: var(--color-black);
}

.label__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.5rem;
  margin-bottom: 0.6rem;
  border-bottom: 1px solid var(--color-black);
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.label__code {
  width: clamp(70px, 9vw, 120px);
  height: 18px;
}

.label__code rect {
  fill: var(--color-black);
}

.label h3 {
  margin: 0 0 0.35rem;
  font-size: clamp(1.2rem, 2.6vw, 2.2rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  color: var(--color-pure-black);
}

.box--1 .label h3 {
  font-size: clamp(1.5rem, 3.6vw, 3rem);
}

.label p {
  margin: 0;
  max-width: 52ch;
  font-size: clamp(0.62rem, 0.85vw, 0.8rem);
  line-height: 1.6;
}

/* spec rows under the label */
.specs {
  margin: 0;
  padding: clamp(0.6rem, 1.2vw, 1rem) clamp(0.8rem, 1.6vw, 1.3rem) clamp(0.8rem, 1.6vw, 1.3rem);
}

.specs div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.35rem 0;
  border-bottom: 1px solid var(--color-red);
  font-size: clamp(0.56rem, 0.75vw, 0.7rem);
  letter-spacing: 0.14em;
}

.specs dt { font-weight: 400; }
.specs dd { margin: 0; font-weight: 700; text-align: right; }

.box__link {
  align-self: flex-start;
  margin: 0 clamp(0.8rem, 1.6vw, 1.3rem) clamp(0.8rem, 1.6vw, 1.3rem);
  padding: 0.35rem 0.6rem;
  border: 1px solid var(--color-red);
  color: var(--color-red);
  text-decoration: none;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.box__link:hover {
  background: var(--color-red);
  color: var(--color-black);
}

/* ---------- small screens: one column, still a pile ---------- */

@media (max-width: 760px) {
  .pile { row-gap: 4.5rem; }
  .box--1, .box--2, .box--3, .box--4 { grid-column: 1 / -1; margin-top: 0; }
  .box--2, .box--4 { margin-left: 6%; }
  .box--1, .box--3 { margin-right: 6%; }
}

@media (prefers-reduced-motion: reduce) {
  .box, .box__cat { transition: none; }
}
</style>
