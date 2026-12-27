<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

// Comments by giscus (https://giscus.app): each post's thread is a GitHub
// Discussion on the site's repo, matched by the page path. Readers sign in
// with GitHub to comment. Nothing to host or moderate here beyond GitHub's own
// tools. Until CATEGORY_ID is filled in, the section says comments are coming.
const props = defineProps<{ slug: string }>()

const REPO = 'raccoonhands1/raccoonware-personal-website'
const REPO_ID = 'R_kgDOMc1MFQ'
const CATEGORY = 'Announcements'   // only the owner and giscus can start threads
const CATEGORY_ID = 'DIC_kwDOMc1MFc4DOded'

const host = ref<HTMLElement | null>(null)

function mount() {
  const el = host.value
  if (!el || !CATEGORY_ID) return
  el.innerHTML = ''
  const s = document.createElement('script')
  s.src = 'https://giscus.app/client.js'
  s.async = true
  s.crossOrigin = 'anonymous'
  const attrs: Record<string, string> = {
    'data-repo': REPO,
    'data-repo-id': REPO_ID,
    'data-category': CATEGORY,
    'data-category-id': CATEGORY_ID,
    'data-mapping': 'pathname',
    'data-strict': '1',
    'data-reactions-enabled': '1',
    'data-emit-metadata': '0',
    'data-input-position': 'top',
    // the site's own theme on the live site; giscus can't fetch it from localhost
    'data-theme': location.hostname === 'localhost' ? 'noborder_dark' : `${location.origin}/giscus.css`,
    'data-lang': 'en',
    'data-loading': 'lazy',
  }
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v)
  el.appendChild(s)
}

onMounted(mount)
watch(() => props.slug, mount)
</script>

<template>
  <section class="comments" aria-label="Comments">
    <h2 class="comments__head">COMMENTS</h2>
    <div v-if="CATEGORY_ID" ref="host" class="comments__thread" />
    <p v-else class="comments__soon">COMMENTS OPEN SOON.</p>
  </section>
</template>

<style scoped>
.comments {
  box-sizing: border-box;
  width: min(100%, 48rem);
  margin-inline: auto;
  padding: clamp(1.6rem, 5vh, 3rem) clamp(1rem, 3vw, 2rem) clamp(2rem, 6vh, 4rem);
  border-top: 1px solid var(--page-ink);
  font-family: var(--font-mono);
  color: var(--page-ink);
}

.comments__head {
  margin: 0 0 1.2rem;
  font-size: clamp(0.7rem, 0.9vw, 0.85rem);
  font-weight: 700;
  letter-spacing: 0.22em;
}

.comments__soon {
  margin: 0;
  color: var(--color-white);
  font-size: 0.8rem;
  letter-spacing: 0.16em;
}
</style>
