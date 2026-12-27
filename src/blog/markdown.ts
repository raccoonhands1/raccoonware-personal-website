// A small Markdown renderer for the blog: enough for writing, nothing more.
//
// Blocks:  # ## ### headings, paragraphs, - / * lists, 1. lists, > quotes,
//          ``` fenced code ```, --- rules, ![alt](src "caption") images
// Inline:  **bold**, *italic*, `code`, [text](url), ~~strike~~
//
// Everything is HTML-escaped first, so a post can't inject markup. Posts are
// only ever written by the site's owner, but escaping keeps it honest.

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const slugify = (s: string) =>
  s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function safeUrl(url: string) {
  const u = url.trim()
  return /^(https?:|mailto:|\/|#|\.)/i.test(u) ? u : '#'
}

function inline(text: string) {
  let s = esc(text)
  // code spans first, protected from the other rules
  const codes: string[] = []
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`)
  s = s
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => `<img src="${safeUrl(src)}" alt="${alt}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => {
      const url = safeUrl(href)
      const ext = /^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : ''
      return `<a href="${url}"${ext}>${t}</a>`
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`)
}

export interface Heading { id: string; text: string; level: number }

export function render(md: string): { html: string; headings: Heading[] } {
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  const headings: Heading[] = []
  let para: string[] = []

  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`)
    para = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!

    // HTML comments are notes to self: dropped
    if (/^\s*<!--/.test(line)) {
      flush()
      while (i < lines.length && !lines[i]!.includes('-->')) i++
      continue
    }

    const fence = line.match(/^```(\w*)\s*$/)
    if (fence) {
      flush()
      const code: string[] = []
      for (i++; i < lines.length && !/^```\s*$/.test(lines[i]!); i++) code.push(lines[i]!)
      const lang = fence[1] ? ` data-lang="${esc(fence[1])}"` : ''
      out.push(`<pre${lang}><code>${esc(code.join('\n'))}</code></pre>`)
      continue
    }

    const h = line.match(/^(#{1,3})\s+(.*)$/)
    if (h) {
      flush()
      const level = h[1]!.length + 1          // # in a post is an h2: the title is the h1
      const html = inline(h[2]!)
      const id = slugify(h[2]!)
      headings.push({ id, text: h[2]!, level })
      out.push(`<h${level} id="${id}">${html}</h${level}>`)
      continue
    }

    if (/^(-{3,}|\*{3,})\s*$/.test(line)) { flush(); out.push('<hr>'); continue }

    const img = line.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/)
    if (img) {
      flush()
      const cap = img[3] ? `<figcaption>${inline(img[3])}</figcaption>` : ''
      out.push(`<figure><img src="${safeUrl(img[2]!)}" alt="${esc(img[1]!)}" loading="lazy">${cap}</figure>`)
      continue
    }

    if (/^>\s?/.test(line)) {
      flush()
      const q: string[] = []
      for (; i < lines.length && /^>\s?/.test(lines[i]!); i++) q.push(lines[i]!.replace(/^>\s?/, ''))
      i--
      out.push(`<blockquote>${render(q.join('\n')).html}</blockquote>`)
      continue
    }

    const ul = /^\s*[-*]\s+/, ol = /^\s*\d+[.)]\s+/
    if (ul.test(line) || ol.test(line)) {
      flush()
      const ordered = ol.test(line)
      const re = ordered ? ol : ul
      const items: string[] = []
      for (; i < lines.length && (re.test(lines[i]!) || (/^\s{2,}\S/.test(lines[i]!) && items.length)); i++) {
        if (re.test(lines[i]!)) items.push(lines[i]!.replace(re, ''))
        else items[items.length - 1] += ' ' + lines[i]!.trim()
      }
      i--
      const tag = ordered ? 'ol' : 'ul'
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`)
      continue
    }

    if (!line.trim()) { flush(); continue }
    para.push(line.trim())
  }
  flush()
  return { html: out.join('\n'), headings }
}
