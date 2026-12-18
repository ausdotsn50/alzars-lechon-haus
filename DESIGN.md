# Design principles: Alzar's Lechon Haus

These are the rules every page of the site follows. Read them before you design or change a page. When a new decision becomes a rule, add it here, with the date and the ticket that holds the detail.

The values (colors, sizes, spacing) live in `src/styles/tokens.css`. This file says how to use them.

## 1. Who the site is for

- Most visitors come from the Facebook Page, on a phone. Design for a phone first, then widen.
- The site has one job: get a visitor to order on Messenger. Every page ends with the final call to action (the `FinalCTA` component).
- What goes on each page was decided on the "What goes on each page" ticket (issue 4). The home page is the summary. Each inner page (Menu, Gallery, About, Contact) holds its full topic. There is no FAQ page: the FAQ is split between Menu and Contact.

## 2. Brand

### Palette

The palette is Fiesta, locked on 2026-09-20: cream, flyer red and flyer gold. Lechon is occasion food, so the red does real work.

- Never write a hex value in a component. Use a token, or add one to `tokens.css`.
- Small text on red is cream, or cream at 78% for muted text (4.6:1). Flyer gold is too light for small text on red (3.6:1).
- Gold as text on cream uses `--color-accent-text`. `--color-accent-strong` is for fills only.
- The decorative colors (`--color-deco-*`) belong to the banderitas and nothing else.

### Logo

There is no text wordmark. The text "Alzar's Lechon Haus" in the header was only a placeholder for the logo. Pick the logo file by its background (decided 2026-12-13):

| Background | File | Used in |
|---|---|---|
| Cream | `logo-mark.png` (red house, cream "A") | Header, favicon, home-screen icon |
| Red | `logo-stacked-white.png` (white house, stacked name) | Footer |

- The image's alt text is the business name.
- The stacked logo is tall and nearly square. Center it above its text. Never put it beside text (see section 4).

### Type

- Headings: Fraunces. Body and interface text: Inter.
- Body text is never smaller than 16 px.
- Use the type scale tokens (`--text-xs` to `--text-3xl`), not new sizes.
- Below the banner, headings use two sizes: `--text-2xl` for a section heading and `--text-xl` for a heading inside a section, such as a step title. A heading inside a section is never as large as the section heading. (2026-12-13, issue 8)

## 3. Backgrounds and rhythm

- No two neighboring sections share a background. Sections alternate between cream, toasted cream (`.band--sunken`) and red. Because neighbors always differ, sections need no divider lines.
- Next to a dark band (a red banner, the final call to action), use toasted cream, not plain cream. The page then eases from dark to light and back. Example: the Menu page runs red, toasted, cream, toasted, deep red. (2026-12-13, issue 7)
- Inside a toasted band the surface pair flips, so cards and buttons stay visible. Components use `--surface` and `--surface-2` for their own fills, not the raw background tokens.
- Food photos always sit on cream or a white mount (`.photomount`), never directly on red. The red and the photos are close in hue.
- If a section can lose its content, plan its fallback so the grounds keep their order. Example: if the family ever withdraws consent for the photos with faces, the About page's Behind the scenes section keeps its two photos without faces. (2026-12-13, issue 8, updated 2026-12-14)

### Banners

- The banderitas (bunting) belong to the home page only. Inner pages do not repeat them.
- No sparks anywhere: not in banners, not in sections, not in the final call to action. (2026-12-13, issue 14)
- The final call to action ("Handa ka na?") is plain deep red on every page, with no confetti and no sparks. (2026-12-13, issue 14)
- The footer carries the woven bilao in darker reds, on every page. Two neighboring red bands never share a texture: the plain call to action above and the weave below each keep a clear edge. (2026-12-13, issue 7)
- An inner-page banner is red, with one of the two approved backgrounds (2026-12-13, issue 7):
  - Woven bilao: a tone-on-tone basket weave in darker reds over the whole band.
  - Embers: flat flame tongues along the bottom edge (gold behind, deep red in front), with no sparks.
- A banner can carry a page photo as a faint backdrop. Turn the photo grey and multiply it into the red at about 40%. It then only darkens the band: cream text keeps its contrast, and the photo's warm colors do not clash with the red. Example: the Menu banner, over `lechon-pit-roasting.jpg`.
- An ember banner can draw its front flames in the ground of the section below it. That section then seems to rise into the band, which softens the change from the dark banner to the light page. The Menu banner does this. (2026-12-13, issue 7)
- The sections below a textured banner carry texture too, so the banner does not stand apart. They carry the woven bilao, tone-on-tone in each section's own cream (darker cream at 8 to 16% strength), across the full width. (2026-12-13, issue 7)
- The home page sections carry the same woven bilao. A red band, such as Occasions, carries the footer's darker-red weave. The hero stays plain, and the first weave fades in below it. (2026-12-13, issue 14)
- Build an inner-page banner with the `PageBanner` component (`band`, `backdrop`, `flames`, `texture`). Build each section below it with `PageSection` (`ground: 'cream' | 'toasted'`). With `texture="weave"` on the banner, every `PageSection` on the page carries the woven bilao. Do not copy the banner's flames or weave into a page. (2026-12-14, issue 17)
- Draw the woven bilao with the `TextureLayer` component, as the first child of the section: `tone="cream"` on cream and toasted cream, `tone="red"` on red, `fadeTop` under a plain section. Do not copy the weave's SVG into a page. (2026-12-14, issue 16)
- All graphics are flat print shapes, like the flyer. No glows and no gradients.

## 4. Layout

### Spacing and size

- Every page works at every width from 320 px to 1440 px: it never scrolls sideways, no text spills out of its box, every link and button is at least 44 px tall, and nothing hides under the header or the order bar. `npm run test:layout` proves it in headless Chrome. For every UI change, run it and look through its screenshots in `layout-screenshots/`. (2026-12-15, issue 32)
- Use the spacing tokens (`--space-*`, `--section-y`, `--gutter`) only. Do not invent in-between values.
- Content is at most `--content-max` (68rem) wide. Running text is at most `--prose-max` (38rem) wide.
- Grids use a fixed number of columns at each breakpoint, for example 2, then 3, then 5. Do not use auto-fill. Fixed counts keep rows even, with no tile alone on a row.
- If the site header shows, a sticky bar sits below it, never under it.

### Corner radius by role

| Token | Role |
|---|---|
| `--radius-sm` (4 px) | Focus outline, small badges |
| `--radius-md` (10 px) | Size buttons and selectable tiles |
| `--radius-lg` (18 px) | Cards and photo mounts |
| `--radius-pill` | Buttons and chips |

### Images beside text

- A photo beside text is exactly as tall as the text column. Take the photo out of the flow and crop it (`object-fit: cover`), so the text alone sets the row height. When the columns stack on phones, the photo uses a fixed shape, such as 16:9. (2026-12-13)
- A logo is never put beside text, because matching heights makes it too small to read. Center it above the text instead.
- Do not add or pad text to make an image fit.

### Group photos

- A photo where every person must show, such as the family portrait, is never cropped beside text. It runs full width above its text, at most 48rem, in its own shape. (2026-12-14)
- Photos with faces show only family members, the people in the family portrait. Crop anyone else out, or leave the photo out. (2026-12-14)

### Tile grids

- A grid of photo tiles whose last row is not full centers that row. Do not leave tiles hanging at the left. (2026-12-14)

### Alignment

- Groups that sit side by side are anchored to the top, level with the neighboring columns. Do not center them vertically.

### Hierarchy

Research basis: Nielsen Norman Group on visual hierarchy, proximity, tabs, carousels and accordions. The review is on issue 8.

- A heading leads its section. Nothing with weight sits above it: a name, a caption or a photo comes after the heading. A person's name under their story is a signature in body type, not display type. (2026-12-13, issue 8)
- Sections that answer the same question sit next to each other. Example: the About page runs Our story, Behind the scenes, How we roast. The two "who" sections are together, and the roast photos lead into the order call. (2026-12-13, issue 8)

## 5. Components

- A new element takes the same form as its siblings. Before you add a widget or a call to action, look at the neighboring elements and reuse their row, card or tile pattern. Example: "Not sure what size? Ask us on Messenger" is the last row of the FAQ list, not a separate card. (2026-12-13)
- No in-page navigation that only scrolls (jump chips). If a control does not filter or change what the visitor sees, leave it out. (2026-12-13)
- Content that opens and closes (steps, FAQ) lets several items stay open. Opening one never closes another, so the page does not jump on phones. (2026-12-13, issue 8)
- FAQ lists use the `Faq` component: `mode="accordion"` (Menu) or `mode="open"` (Contact), with entries named by their `faq.json` id. Only approved entries render. An extra last row, such as "Not sure what size?", goes in its `after` slot, so it keeps the row format. (2026-12-14, issue 17)
- Filter chips wrap onto more lines and never scroll sideways. Each chip shows its count, and the chosen chip has the gold fill (`--color-accent`), never the order red. A full-screen viewer opened from a filtered grid steps only through the items that show. Example: the Gallery page. (2026-12-14, issue 18)
- A clip shows only its poster and a round play mark until the visitor plays it. The page has no `<video>` element, so no clip data loads before then. (2026-12-14, issue 18)
- The full-screen viewer shows each photo and clip whole and in its own shape, at every window size. Nothing runs off the screen or under the count. (2026-12-18)
- A part that script folds is in the built HTML. When no script runs, the part shows. Example: the Contact QR card behind its confirm tick. The script hides the part, but the markup never does. (2026-12-14, issue 20)
- Do not hide a page's main content behind tabs or a swipe strip. Most visitors stay on the first tab or stop after a few cards. Show every item's title, as the About page's timeline does. (2026-12-13, issue 8)
- Every link and button is at least 44 px tall (`--tap-min`). This includes every Messenger Link. Where space is tight, such as the header's Messenger Link, use `.btn--compact`: smaller text and padding, the same 44 px height. (2026-12-14, issue 14)
- A link that stands alone, such as a header page link, keeps its text size. Only its tap target grows to 44 px, with the text centered in it. Example: the desktop header's page links. (2026-12-15, issue 45)
- A row of size chips stays in one row at every width, with "kg" on each chip. Where the row is tight, the card and the row first use less side padding. If that is not enough, the chips use a smaller size from the type scale, never below `--text-xs`. The chips keep their 44 px height. Example: the home page size picker below 340 px uses less padding and keeps its text size. (2026-12-14, issue 42)
- The phone menu button shows the bare three bars, with no outline or fill. Its tap target stays 44 px, and the bars line up with the right content edge, as the logo does on the left. Its focus ring sits inside the tap target, so it stays on the screen at 320 px. A tap shows no grey highlight. In Windows High Contrast mode, the bars use the system text color, so they stay visible. (2026-12-14, issue 27)
- On phones, the header shows the logo at the left and the menu bars at the right. The Messenger Link sits in an order bar fixed to the bottom of the screen, at full width. When the header slides away, the bar stays on the screen. The page ends above the bar, so the bar covers none of the footer. Desktop keeps links left, logo center, Order right, and has no order bar. A centered logo between the narrow bars and the wide Order button looked unbalanced. (2026-12-14, issue 40)
- If the order bar label does not fit on one line, for example with large text, it wraps and the bar grows. A script measures the bar, so the page still ends above it. Before the script runs, the page counts a one-line label. (2026-12-15, issue 44)
- A page switch is the browser's own cross-fade (`@view-transition` in `global.css`), never Astro's `ClientRouter`. The router swaps pages with script, so the touch-screen Messenger script does not run again. The header and footer stay still during the fade. With reduced motion, there is no fade. A link to a site page in the header or footer carries `data-astro-prefetch`. Its page starts to load at a hover, a keyboard focus or a touch. (2026-12-14, issue 35)
- Buttons use the `.btn` classes. Red (`.btn--primary`) on cream, gold (`.btn--onDark`) on red, outline (`.btn--ghost`) for the second action.
- Buttons in one row have the same size, and each label stays on one line. If the labels do not fit side by side, the buttons stack, each at full width. Example: Call and Facebook page on the Contact page. (2026-12-14, issue 26)

### Footer

The footer is one centered stack at every width (approved 2026-12-13): the stacked logo, the short description, the pages in one row, the contacts in one row, then the copyright. On phones the contacts are round icon buttons. From tablet width up they show the icon and the label.

## 6. Text

- Never use the middot (·) as a separator. Separate rows of links by space alone. Inside a line, use a comma ("Whole Lechon, 20 kg"), parentheses ("Size (live weight)") or a period. (2026-12-13)
- During layout work, keep approved copy word for word. Copywriting is a separate, later step.
- Prices, sizes and contact details come from `src/data/*.json`, never typed into a component.

## 7. Accessibility checklist

- Never remove the focus outline. It is 3 px of non-brand blue (`--color-focus`), so it shows on red and on cream.
- Text contrast is at least 4.5:1 against its background.
- Every tap target is at least 44 px.
- A button that shows only an icon keeps its label for screen readers.
- Decorative lettering that repeats visible text is hidden from screen readers.
- Under reduced motion, transitions are off and animations do not run.

## 8. Where the decisions are recorded

The map "Finish the Alzar's Lechon Haus site" (issue 2) lists every decision, with a link to the ticket that holds its detail. The Menu prototype and its review are on "Prototype the Menu page" (issue 7). The About prototype, its evaluation and its research are on "Prototype the About page" (issue 8).
