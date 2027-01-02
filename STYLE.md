# raccoonware — visual style

The house style for this site. It is a **system**, not a reproduction of any one
reference. A screenshot was used to kick it off; that screenshot is not the
spec. Do not clone its warped line field, its QR block, its "CREATIVE ✦
DEVELOPER" lockup, or its exact bar layout. What carries over is the *grammar*:
thin black rules, a flat red field, mono micro-copy, and one loud piece of art.

---

## 1. Colour

Five tokens, defined on `:root` in `src/style.css`. Always use the token.

| Token | Value | Role |
| --- | --- | --- |
| `--color-red` | `#FF2340` | The field. Full-bleed background of a hero or feature band. |
| `--color-black` | `#080808` | Every rule, border, tick, glyph and body mark. Also outlines. |
| `--color-white` | `#C6C6C6` | Inverted panels and light marks on the red. |
| `--color-pure-black` | `#000000` | Solid display type, and the cursor outline. |
| `--color-pure-white` | `#FFFFFF` | The cursor fill. |

Rules:

- **Never** write a raw hex in a component. Reach for a token every time.
- The palette is two-tone by default: black on red.
- The softened pair (`#080808` / `#C6C6C6`) is for rules, micro-copy and
  panels. The pure pair (`#000000` / `#FFFFFF`) is reserved for the two loudest
  elements: **solid display type** and **the cursor**. Don't mix them up.
- No gradients, no shadows, no blur, no translucency over the red. Flat only.
- Need a fourth value? You don't. Use negative space or a rule instead.

## 2. Thin lines — the core motif

Lines are the structure. They are how the page is divided, measured and
annotated. They are **not** decoration draped over the content.

- **Weight: `1px`, always.** One hairline, `var(--color-black)`, never `2px`,
  never a soft grey. The only exception is the underline on an active nav item.
- **Rules divide; they do not float.** Every line should be doing a job:
  separating two cells, capping a band, tying an index number to its label,
  marking a measurement.
- **Cell grid.** Group micro-content into cells sharing hairline borders —
  `border-right` on each, `border-bottom` on the row, an outer `1px` frame on
  the section. This is the top-bar pattern.
- **Ruler strips.** A narrow column (~`2.4rem`) with `repeating-linear-gradient`
  ticks every `12px`, plus a rotated label. Use along an outside edge only.
- **Ticker rails.** Thin `border-block` strips of scrolling mono — binary runs
  and `//////` separators broken up with real words (a stack list, a process
  line). They bracket a display band above and below.
- **Never run a dense line field behind the artwork.** Two competing textures in
  the same rectangle cancel each other out. The lines hold the edges; the art
  holds the middle.

## 3. Type

- **One family: JetBrains Mono** (`--font-mono`), loaded in `index.html`.
  Everything is mono — the terminal feel is the brand.
- **Micro-copy**: `~0.5–0.7rem`, `letter-spacing: 0.06–0.28em`, uppercase.
  Status readouts, tickers, chips, ruler labels, figure captions.
- **Statement type**: `~2rem`, weight `800`, `letter-spacing: -0.045em`, ruled
  above and below, with a two-digit index (`01`, `02`, `03`) and a short dash.
- **Display wordmark**: weight `800`, `letter-spacing: -0.055em`, **solid
  `--color-pure-black`** — no fill-and-outline treatment. The name reads as one
  heavy black mass against the red, the way the statement type does. Sized to
  the content column, never run full-bleed under the artwork.
- Uppercase for anything structural. Sentence case is allowed only in song
  titles and artist names, which keep their own.

## 4. Layout

- **Two columns, not full-bleed bands.** A ruler strip on the outside edge,
  then a content column of stacked bands (bar → ticker → name → statement →
  music player) each divided by a hairline, then the
  artwork owning the entire opposite side, floor to ceiling.
- Display type sits **inside the content column**, sized to that column. Do not
  run a wordmark across the full width underneath the artwork — the art gets an
  uninterrupted edge-to-edge side of its own.
- **The hero is exactly one viewport.** `height: 100dvh`, `overflow: hidden`,
  and a grid whose stage row is `minmax(0, 1fr)` so the slack goes to the art.
  No scrollbar on the landing route, ever.
- **The art is the subject.** It gets a full-height column of its own — roughly
  half the viewport — and is never cropped: size the column as a *fraction* of
  the grid and let the runtime `Fit.Contain` letterbox inside it. Never size the
  canvas from the artboard's own ratio; that forces the grid open, crops the
  art and pushes the bottom rail off-screen.
- Every flex/grid child holding a canvas needs `min-width: 0; min-height: 0`.
- Copy shrinks before the art does. Clamp type against `vh` as well as `vw` so
  a short window compresses the text instead of overflowing the screen.
- Annotate the art like a plate in a manual: a `FIG. 01 —` caption in
  micro-copy, and a hairline on the side where it meets the page.

## 5. Motion

- Slow, mechanical, looping. Tickers scroll linearly and forever; nothing
  eases, bounces or fades in on scroll.
- The one exception is the hero's intro, which plays once on load. The cat's
  entrance lives in the .riv (`Artboard` › `Timeline 1`). After a 0.5s
  hold (page-load jank would otherwise eat the first frames): the big white
  bolt wipes in first; the other bolts strike out from their tips on a
  stagger (the same technique as `transition_bolt`); once the white bolt has
  landed, the cat slides in right-to-left in a straight line (no scale, no
  rotation) with its yellow eyebrow riding alongside — that shape is part of
  the face, not a bolt — clipped to the area up-left of the white bolt
  (`cat_mask`) so it emerges from behind it — no fade, it moves in fully
  opaque. The eye sparkles are part of the face: always there, never
  popped. A second state machine layer (`twinkle`) runs forever: the eye
  sparkles breathe slowly, and every other star is a sparkle — a glint that
  flashes tall, then wide, then settles, drifts with one shimmer, then
  swells and collapses as it spins out — spread round the whole piece, on
  staggered timings that start once the cat has landed.
  The same layer twitches the back ear now and then (re-pivoted to its
  base). Star paths are recentred so they pivot on their own centre. CSS
  never fades or moves the canvas.
- When the intro finishes, Layer 1 hands off (exit time 100%) to `wobble`, a
  6s loop that slowly flexes every bolt as one piece: a slow wave travels
  tip to end, each point's sideways offset set only by how far along the
  bolt it sits, so the bolt never thins (area stays within a few %). Tips
  are anchored; the big white bolt is pinned at both ends. It has to
  be on Layer 1 because the intro owns those vertices.
- The twinkle layer also breathes the cat (head ~6px, body ~2.5px, 4 breaths
  per loop).
- Scroll depth: `depth` is a linear animation outside the state machine.
  The hero scrubs it 0–1s with its scroll progress (`RiveCanvas.scrub`).
  The cat holds still together with the big white bolt (incl. its upper
  segment 'Shape 4'), the red cheek marks and the eyebrow. Bolts drawn in
  front of the cat rise and swing out left, clear of the face; the bolts
  behind it sink; the stars sink the most.
- The cat's face follows the cursor anywhere on the page: the .riv's hit
  area is oversized, and `RiveCanvas` relays pointer moves from the whole
  window, easing far-off positions (tanh) so the face turns without
  distorting.
- The footer's tail (`footer` › `sway`) swings slowly on a loop, the motion
  travelling down the bone chain to the tip.
- The footer is full width: the tail's red field spans the page with SAY HI.
  and the email in black on it, bottom left (the hero's ink, so the page ends
  the way it began), then a row of icon cells and the rail. No section label.
  The email is click-to-copy (no mailto): a small copy icon rises in, holds
  ~1s and lifts out. Brushing the pointer through the area around the tail kicks a three-joint spring chain that whips and settles; the
  sway fades out while it's played with and back in once it's left alone.
  The .riv state is a direct blend (base, idle, l0..r2) built by brush.py.
- No transition into the dark page: everything below the hero is
  permanently dark (`.dark-zone`), and the page cuts hard from the primary
  colour to black where the hero ends.
- Awards and honors come first in the dark page (`Awards.vue`), then
  Selected Work. One long yarn strand makes long sweeping passes across the
  section — left to right, right to left, left to right — each crossing the
  one before (turning around just off-screen), then a last stretch curls up
  along the bottom and stops, so it ends up looking like a web; the winged plaques (monochrome, uniform: bordered plaque, number
  medallion, ribbon label, four-feather wings) sit in its openings, on top of
  it. Bigger wins get bigger plaques: large for 1st/2nd place and SkyDeck,
  medium for hackathon wins, small for the rest. When the section first comes
  into view a yarn ball rolls the whole route once (steady, easing out only at
  the end), laying the strand behind it; each plaque pops in as the ball
  passes, and the ball rests at the end of the strand. The ball is solid
  `--color-red` (#FF2340) yarn with dark gaps between curved bands.
- SHOWCASE (`Work.vue`) is a ring of posters, one per project, on the inside
  of a cylinder: the current one faces you, front and centre; its neighbours
  angle away and fall into shade. Each poster is red with black type (the
  hero's ink): number, status, cat mark, the name set to fill the width,
  one line, a double-ruled award stamp, spec rows, barcode. The ring loops.
  The page scrolls past it normally; sideways scroll (trackpad, shift+wheel),
  drag, swipe, or clicking a side poster turns it, and it always comes to rest
  on one. On phones the next poster peeks in at the edge. An index of all
  projects sits below.
- The hero's music player (`MusicPlayer.vue`): a black card with a record
  hanging over its top edge. On play the record rises while easing up to
  33 1/3, then turns at a steady speed; a thick progress line is drawn out of
  its side. The LAST LISTENED tab stands on the card's top edge only while the
  song is at 0%; on play it lifts off as a capsule, runs along the bar's path
  and is absorbed. Pause eases the record out within a third of a second and it stays
  wherever it stopped; next/previous gives it a shove. Dragging the record
  scratches: the song follows the hand, backwards too. Space plays and
  pauses. No Last.fm set up, or
  Last.fm down: no player, and the space stays empty.
- BLOG (`/blog`, `src/components/blog/`) is a ledger: ruled rows grouped by
  year (date, title, summary, minutes), hover inverts a row. Posts are
  Markdown files in `src/posts/` (see its README); `/blog/<slug>` is built to be
  read: dark page, light grey body text, red title/headings/links, one
  centred ~48rem column, older/newer cells at the end.
- Interactivity is pointer-driven and continuous — the Rive cat tracking the
  cursor is the model. No click-to-reveal.
- Honour `prefers-reduced-motion: reduce`: stop the tickers, hold the art.

## 6. Tone

Dry, technical, slightly deadpan. The status readout is the voice:

```
BOOTING PORTFOLIO…
STACK: LOADED
CAT: FOLLOWING CURSOR
```

It sells one thing: a software engineer. The cat is the site's mascot and
its one loud piece of art, not a second career — don't frame the owner as an
illustrator. Never use the word "passionate". Do not invent facts about
availability, location, or clients.

## 7. Every page

- Every route renders inside `PageShell`
  (`src/components/layout/`): the black outer border, the red field, and the
  brand cursor. The border around the whole page is non-negotiable.
- Every page except the blog starts with `SiteBar` (the blog has its own bar:
  the cat mark, home, on the left; the social icons on the right): the site's own pages in one cell (bold; the active page's cell stays filled black) and external profiles as monochrome
  icons (`SocialIcon`) in a separate cell. The footer repeats the icons as
  a row of cells.
  Both cells split into equal full-height quarters (one per page, one per
  icon); hovering one fills it black from the top down and turns its text or
  icon red.
- Phones (≤700px): the hero stacks (bar, name and statement, then the cat
  filling the rest of the screen, with the music player along the bottom); awards become one tall column with the
  strand zig-zagging between plaques; the boxes go single-column below 900px;
  the footer's SAY HI. drops below the tail onto the red. Body text on phones
  never goes below ~10.5px.
- No third-party UI skins. Pages are built from the same bands and rules as
  the landing.

## 8. Checklist before shipping a new section

- [ ] Only `--color-red`, `--color-black`, `--color-white` appear.
- [ ] Every rule is `1px` and separates something.
- [ ] All type is JetBrains Mono; display type is solid `--color-pure-black`.
- [ ] The section is band-structured with hairline dividers.
- [ ] Artwork gets the slack height and its own column.
- [ ] No scrollbar where the design says one screen.
- [ ] Reduced-motion path tested.

---

## 9. The cursor

The pointer is part of the brand, not a Rive asset. It lives in
`src/components/landing/CustomCursor.vue` and follows the same two rules as the
display type used to: `--color-pure-white` fill, thick `--color-pure-black`
outline, stroke painted **behind** the fill (`paint-order="stroke"` on the SVG path, the direct
analogue of `paint-order: stroke fill` in CSS).

- Shape: a rounded right-pointing arrow, `stroke-linejoin: round`,
  `stroke-width: 16` against a `0 0 100 100` viewBox.
- Hotspot sits at the tip of the arrow (`0.88, 0.5` of the viewBox).
- The native cursor is hidden only *after* the first real pointer move, via
  `html.custom-cursor-active` — never leave a window with no cursor at all.
- Coarse pointers (touch) keep the system default; the component no-ops.
- States are scale-only: `1.18` over interactive elements, `0.8` while
  pressed. The press lands in ~55ms; hover and release spring back in
  ~150ms with a slight overshoot. No colour change, no trail, no lag/lerp — the arrow tracks the
  pointer exactly.
