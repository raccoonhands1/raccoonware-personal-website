<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageShell from '../layout/PageShell.vue'
import SiteBar from '../layout/SiteBar.vue'
import { posts, postBySlug, stamp } from '../../blog/posts'

const route = useRoute()
const post = computed(() => postBySlug(String(route.params.slug)))
const index = computed(() => posts.findIndex((p) => p.slug === post.value?.slug))
// posts are newest first: "newer" is the one before, "older" the one after
const newer = computed(() => (index.value > 0 ? posts[index.value - 1] : undefined))
const older = computed(() => (index.value >= 0 ? posts[index.value + 1] : undefined))

const siteTitle = document.title
onBeforeUnmount(() => { document.title = siteTitle })
watch(post, (p) => {
  document.title = p ? `${p.title} — Clayton Cruse` : 'Not found — Clayton Cruse'
}, { immediate: true })
</script>

<template>
  <PageShell>
    <SiteBar />

    <article v-if="post" class="post">
      <header class="post__head">
        <RouterLink to="/blog" class="post__back">← ALL POSTS</RouterLink>
        <h1>{{ post.title }}</h1>
        <div class="post__meta">
          <span>{{ stamp(post.date) }}</span>
          <span>{{ post.minutes }} MIN READ</span>
          <span v-for="t in post.tags" :key="t">#{{ t.toUpperCase() }}</span>
          <span v-if="post.draft" class="post__draft">DRAFT</span>
        </div>
      </header>

      <!-- eslint-disable-next-line vue/no-v-html: rendered from our own escaped Markdown -->
      <div class="prose" v-html="post.html" />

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

    <section v-else class="post post--missing">
      <h1>NO SUCH POST.</h1>
      <RouterLink to="/blog" class="post__back">← ALL POSTS</RouterLink>
    </section>
  </PageShell>
</template>

<style scoped>
.post {
  font-family: var(--font-mono);
  color: var(--page-ink);
}

.post__head {
  padding: clamp(1.2rem, 4vh, 2.5rem) clamp(0.85rem, 2vw, 1.6rem) clamp(1rem, 3vh, 1.6rem);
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
  background: var(--color-pure-black);
  color: var(--page-bg);
}

.post h1 {
  margin: 0 0 1.2rem;
  max-width: 20ch;
  font-size: clamp(2rem, 6.5vw, 5.5rem);
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.055em;
  text-transform: uppercase;
  color: var(--page-ink-strong);
}

.post__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.6rem;
  font-size: clamp(0.62rem, 0.8vw, 0.78rem);
  letter-spacing: 0.16em;
}

.post__draft {
  padding: 0 0.4em;
  border: 1px solid currentColor;
}

/* ---------- the body ---------- */

.prose {
  max-width: 68ch;
  padding: clamp(1.4rem, 4vh, 2.6rem) clamp(0.85rem, 2vw, 1.6rem) clamp(2rem, 6vh, 4rem);
  font-size: clamp(0.86rem, 1vw, 1rem);
  line-height: 1.8;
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

.prose :deep(a:hover) {
  background: var(--color-pure-black);
  color: var(--page-bg);
  text-decoration: none;
}

.prose :deep(strong) { font-weight: 800; }

.prose :deep(code) {
  padding: 0.05em 0.35em;
  background: var(--color-pure-black);
  color: var(--page-bg);
  font-size: 0.9em;
}

.prose :deep(pre) {
  position: relative;
  margin: 1.6em 0;
  padding: 1.1em 1.2em;
  overflow-x: auto;
  background: var(--color-pure-black);
  color: var(--page-bg);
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
  border-left: 3px solid var(--color-pure-black);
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
  background: var(--color-pure-black);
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
