<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageShell from '../layout/PageShell.vue'
import BlogBar from './BlogBar.vue'
import Comments from './Comments.vue'
import { posts, postBySlug, stamp } from '../../blog/posts'

const route = useRoute()
const post = computed(() => postBySlug(String(route.params.slug)))
const index = computed(() => posts.findIndex((p) => p.slug === post.value?.slug))
// posts are newest first: "newer" is the one before, "older" the one after
const newer = computed(() => (index.value > 0 ? posts[index.value - 1] : undefined))
const older = computed(() => (index.value >= 0 ? posts[index.value + 1] : undefined))

// reading progress: how far through the post body the reader is, 0..1
const body = ref<HTMLElement | null>(null)
const progress = ref(0)
function onScroll() {
  const el = body.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const travel = r.height - window.innerHeight * 0.6
  progress.value = Math.max(0, Math.min(1, (window.innerHeight * 0.4 - r.top) / Math.max(1, travel)))
}
onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  onScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
watch(() => route.params.slug, () => requestAnimationFrame(onScroll))


const siteTitle = document.title
onBeforeUnmount(() => { document.title = siteTitle })
watch(post, (p) => {
  document.title = p ? `${p.title} — Clayton Cruse` : 'Not found — Clayton Cruse'
}, { immediate: true })
</script>

<template>
  <PageShell>
    <BlogBar />
    <article v-if="post" class="post dark-zone">
      <header class="post__head">
        <RouterLink to="/blog" class="post__back">← ALL POSTS</RouterLink>
        <h1>{{ post.title }}</h1>
        <div class="post__meta">
          <span>{{ stamp(post.date) }}</span>
          <span class="post__time">
            <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" /><path d="M8 4.2V8l2.6 1.6" /></svg>
            {{ post.minutes }} MIN READ
          </span>
          <span v-if="post.draft" class="post__draft">DRAFT</span>
        </div>
      </header>

      <!-- eslint-disable-next-line vue/no-v-html: rendered from our own escaped Markdown -->
      <div ref="body" class="prose" v-html="post.html" />

      <div
        class="gauge"
        role="progressbar"
        aria-label="Reading progress"
        :aria-valuenow="Math.round(progress * 100)"
        aria-valuemin="0"
        aria-valuemax="100"
        :style="{ '--p': progress }"
      >
        <span class="gauge__ticks" />
        <span class="gauge__ticks gauge__ticks--read" />
        <span class="gauge__mark">
          <span class="gauge__num">{{ String(Math.round(progress * 100)).padStart(3, '0') }}%</span>
        </span>
      </div>

      <Comments :slug="post.slug" />

      <nav class="post__nav" aria-label="More posts">
        <RouterLink v-if="older" :to="`/blog/${older.slug}`" class="post__step">
          <span>← OLDER</span>
          <strong>{{ older.title }}</strong>
        </RouterLink>
        <span v-else class="post__step post__step--none" />
        <RouterLink v-if="newer" :to="`/blog/${newer.slug}`" class="post__step post__step--next">
          <span>NEWER →</span>
          <strong>{{ newer.title }}</strong>
        </RouterLink>
        <span v-else class="post__step post__step--none" />
      </nav>
    </article>

    <section v-else class="post post--missing dark-zone">
      <h1>NO SUCH POST.</h1>
      <RouterLink to="/blog" class="post__back">← ALL POSTS</RouterLink>
    </section>
  </PageShell>
</template>

<style scoped>
/* Built to be read: dark page, light body text, one centred column. The
   title, headings and links keep the red. */
.post {
  min-height: calc(100dvh - var(--frame-gutter) * 2 - 3.2rem);
  font-family: var(--font-mono);
  color: var(--page-ink);
  background: var(--page-bg);
}

.post__head,
.prose,
.post__nav {
  box-sizing: border-box;
  width: min(100%, 48rem);
  margin-inline: auto;
}

.post__head {
  padding: clamp(2rem, 7vh, 4.5rem) clamp(1rem, 3vw, 2rem) clamp(1.2rem, 3vh, 1.8rem);
  border-bottom: 1px solid var(--page-ink);
}

.post__back {
  display: inline-block;
  margin-bottom: clamp(1.2rem, 4vh, 2.4rem);
  color: var(--page-ink);
  text-decoration: none;
  font-size: clamp(0.62rem, 0.8vw, 0.78rem);
  font-weight: 700;
  letter-spacing: 0.22em;
}

.post__back:hover,
.post__back:focus-visible {
  background: var(--page-ink);
  color: var(--page-bg);
}

.post h1 {
  margin: 0 0 1.2rem;
  max-width: 20ch;
  font-size: clamp(2rem, 5.5vw, 4.2rem);
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.055em;
  text-transform: uppercase;
  color: var(--color-white);   /* same as the body text */
}

.post__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.6rem;
  font-size: clamp(0.62rem, 0.8vw, 0.78rem);
  letter-spacing: 0.16em;
}

.post__time {                        /* date left, reading time right */
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.5em;
}

.post__time svg {
  width: 1.15em;
  height: 1.15em;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
}

.post__draft {
  padding: 0 0.4em;
  border: 1px solid currentColor;
}

/* ---------- the body ---------- */

.prose {
  padding: clamp(1.6rem, 5vh, 3rem) clamp(1rem, 3vw, 2rem) clamp(2.4rem, 8vh, 5rem);
  color: var(--color-white);
  font-size: clamp(0.95rem, 1.05vw, 1.05rem);
  line-height: 1.85;
}

.prose :deep(p) { margin: 0 0 1.3em; }

.prose :deep(h2),
.prose :deep(h3),
.prose :deep(h4) {
  margin: 2.2em 0 0.7em;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
  text-transform: uppercase;
  color: var(--page-ink-strong);
}

.prose :deep(h2) {
  font-size: 1.6em;
  padding-bottom: 0.35em;
  border-bottom: 1px solid var(--page-ink);
}
.prose :deep(h3) { font-size: 1.25em; }
.prose :deep(h4) { font-size: 1em; letter-spacing: 0.08em; }

.prose :deep(a) {
  color: inherit;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}

.prose :deep(a) { color: var(--page-ink); }

.prose :deep(a:hover) {
  background: var(--page-ink);
  color: var(--page-bg);
  text-decoration: none;
}

.prose :deep(strong) { font-weight: 800; color: var(--color-pure-white); }

.prose :deep(code) {
  padding: 0.05em 0.35em;
  background: rgb(198 198 198 / 0.12);
  color: var(--color-pure-white);
  font-size: 0.9em;
}

.prose :deep(pre) {
  position: relative;
  margin: 1.6em 0;
  padding: 1.1em 1.2em;
  overflow-x: auto;
  background: var(--color-pure-black);
  border: 1px solid var(--page-ink);
  color: var(--color-white);
  font-size: 0.86em;
  line-height: 1.6;
}

.prose :deep(pre[data-lang])::before {
  content: attr(data-lang);
  position: absolute;
  top: 0.5em;
  right: 0.8em;
  font-size: 0.72em;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  opacity: 0.7;
}

.prose :deep(pre code) { padding: 0; background: none; font-size: inherit; }

.prose :deep(blockquote) {
  margin: 1.6em 0;
  padding: 0.2em 0 0.2em 1.2em;
  border-left: 3px solid var(--page-ink);
  font-style: italic;
}

.prose :deep(ul),
.prose :deep(ol) { margin: 0 0 1.3em; padding-left: 1.4em; }
.prose :deep(li) { margin: 0.3em 0; }
.prose :deep(ul) { list-style: square; }

.prose :deep(hr) {
  margin: 2.4em 0;
  border: 0;
  border-top: 1px solid var(--page-ink);
}

.prose :deep(figure) { margin: 1.8em 0; }
.prose :deep(img) { display: block; max-width: 100%; border: 1px solid var(--page-ink); }
.prose :deep(figcaption) {
  margin-top: 0.5em;
  font-size: 0.78em;
  letter-spacing: 0.12em;
}

/* ---------- reading progress: a ruler down the right edge ----------
   Fine ticks, a long one every tenth (the hero's ruler, stood on end). The
   ticks you've read turn red; a pointer with the percentage rides down. */

.gauge {
  --p: 0;
  --tick: rgb(198 198 198 / 0.28);
  position: fixed;
  /* centred in the space under the bar, about 60% of the screen tall */
  top: calc(50% + 1.6rem);
  height: min(60dvh, 560px);
  transform: translateY(-50%);
  right: calc(var(--frame-gutter) + clamp(0.7rem, 1.6vw, 1.4rem));
  width: 14px;
  pointer-events: none;
}

.gauge__ticks {
  position: absolute;
  inset: 0;
  background:
    /* long tick every tenth of the way */
    repeating-linear-gradient(to bottom, var(--c, var(--tick)) 0 1px, transparent 1px 10%) right / 14px 100% no-repeat,
    /* short ticks */
    repeating-linear-gradient(to bottom, var(--c, var(--tick)) 0 1px, transparent 1px 1%) right / 7px 100% no-repeat;
}

.gauge__ticks--read {
  --c: var(--page-ink);
  clip-path: inset(0 0 calc((1 - var(--p)) * 100%) 0);
}

.gauge__mark {
  position: absolute;
  right: 0;
  top: calc(var(--p) * 100%);
  width: 22px;
  height: 2px;
  margin-top: -1px;
  background: var(--page-ink);
}

.gauge__num {
  position: absolute;
  right: calc(100% + 0.5rem);
  top: 50%;
  transform: translateY(-50%);
  color: var(--page-ink);
  font-size: 0.62rem;
  letter-spacing: 0.12em;
  white-space: nowrap;
}

@media (max-width: 700px) {
  .gauge { right: calc(var(--frame-gutter) + 0.3rem); width: 8px; }
  .gauge__mark { width: 12px; }
  .gauge__num { display: none; }
}

/* ---------- older / newer ---------- */

.post__nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-top: 1px solid var(--page-ink);
}

.post__step {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: clamp(1rem, 3vh, 1.6rem) clamp(0.85rem, 2vw, 1.6rem);
  color: var(--page-ink);
  text-decoration: none;
}

.post__step + .post__step { border-left: 1px solid var(--page-ink); }
.post__nav { border-inline: 1px solid var(--page-ink); }
.post__step--next { text-align: right; }

.post__step span {
  font-size: clamp(0.62rem, 0.8vw, 0.78rem);
  letter-spacing: 0.22em;
}

.post__step strong {
  font-size: clamp(0.9rem, 1.6vw, 1.3rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  text-transform: uppercase;
}

a.post__step:hover,
a.post__step:focus-visible {
  background: var(--page-ink);
  color: var(--page-bg);
}

.post--missing {
  padding: clamp(1.2rem, 5vh, 3rem) clamp(0.85rem, 2vw, 1.6rem);
}

@media (max-width: 700px) {
  .post__nav { grid-template-columns: 1fr; }
  .post__step + .post__step { border-left: 0; border-top: 1px solid var(--page-ink); }
  .post__step--next { text-align: left; }
}
</style>
