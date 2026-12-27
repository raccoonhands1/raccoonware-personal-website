# Writing a post

1. Add a file here named `YYYY-MM-DD-your-slug.md`. The date is the post's
   date; the slug is its URL: `/blog/your-slug`.
2. Start it with a header:

   ```
   ---
   title: Your title
   summary: One line shown on the blog index.
   tags: rust, compilers
   draft: true
   ---
   ```

   `summary`, `tags` and `draft` are optional. Drafts show on the dev server
   only; delete the line (or set `false`) to publish.
3. Write Markdown below it: `#`, `##`, `###` headings, paragraphs, `-` or
   `1.` lists, `>` quotes, fenced code blocks, `---` rules, `**bold**`,
   `*italic*`, `` `code` ``, `[links](https://…)`, and images
   `![alt](/images/x.png "optional caption")` (put image files in
   `public/images/`).
4. `<!-- comments -->` are notes to yourself and never render.

This README isn't a post: only files starting with a date are picked up.
