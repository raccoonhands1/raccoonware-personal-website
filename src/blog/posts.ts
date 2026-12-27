// Blog posts: one Markdown file each in src/posts/, named
//   YYYY-MM-DD-the-slug.md
// with a header block:
//   ---
//   title: The post's title
//   summary: One line for the index (optional)
//   tags: rust, compilers (optional)
//   draft: true            (optional: shown in dev, hidden on the live site)
//   ---
// The date and URL come from the filename: /blog/the-slug.
import { render, type Heading } from './markdown'

export interface Post {
  slug: string
  date: string          // YYYY-MM-DD
  title: string
  summary: string
  tags: string[]
  draft: boolean
  minutes: number
  html: string
  headings: Heading[]
}

const files = import.meta.glob('../posts/[0-9]*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

function parse(path: string, raw: string): Post | null {
  const name = path.split('/').pop()!.replace(/\.md$/, '')
  const m = name.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/)
  if (!m) return null
  const [, date, slug] = m as unknown as [string, string, string]

  const meta: Record<string, string> = {}
  let body = raw
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n?/)
  if (fm) {
    body = raw.slice(fm[0].length)
    for (const line of fm[1]!.split('\n')) {
      const kv = line.match(/^(\w+):\s*(.*)$/)
      if (kv) meta[kv[1]!.toLowerCase()] = kv[2]!.trim()
    }
  }

  const words = body.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length
  const { html, headings } = render(body)
  return {
    slug,
    date,
    title: meta.title || slug.replace(/-/g, ' '),
    summary: meta.summary || '',
    tags: meta.tags ? meta.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    draft: meta.draft === 'true',
    minutes: Math.max(1, Math.round(words / 220)),
    html,
    headings,
  }
}

/** Newest first. Drafts only show while developing. */
export const posts: Post[] = Object.entries(files)
  .map(([path, raw]) => parse(path, raw))
  .filter((p): p is Post => !!p && (!p.draft || import.meta.env.DEV))
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

export const postBySlug = (slug: string) => posts.find((p) => p.slug === slug)

/** 2026-07-17 -> 2026.07.17 */
export const stamp = (date: string) => date.replace(/-/g, '.')
