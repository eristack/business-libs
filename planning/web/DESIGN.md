# Web design direction: "The Ledger"

Supersedes all visual decisions in PLAN.md. Content, routes, i18n and data layer stay; the look, hierarchy and layout are new.

## Why this direction
Eristack's subject is ledgers, money and boring correctness. The site should look like a well-made engineering document: a spec sheet or a ledger book, not a SaaS landing page. Real code, real numbers and rules (lines) are the imagery. It must feel deliberate, quiet and confident, and clearly distinct from erista.id (dark, agency) while sharing the plain, confident tone.

What is wrong with the old design (do not repeat): every section is a grid of equal-weight rounded cards on a grey-blue background; nothing leads the eye; Inter + emerald is the default template look; centered/boxy composition; decoration without meaning.

## Principles
1. **Rules, not boxes.** Hairline rules and whitespace create structure. No card grids. Radius at most 2px.
2. **One loud thing per screen.** Huge serif headline, or one specimen. Everything else is quiet.
3. **Data is the decoration.** Numbers, code, tables, version strings, tabular figures. No stock imagery, no icons for decoration, no gradients, no shadows.
4. **Editorial grid.** 12 columns. Sections have a left margin label (mono, small: `01 — Packages`) in cols 1-3 and content in cols 4-12 on desktop; stacked on mobile.
5. **Honest motion.** Underline and color transitions only (120ms). Respect reduced motion.

## Tokens (CSS variables; keep existing semantic names so components keep working, change values)
Light "paper": `--canvas #F3F0E8` (page), `--surface #EAE6DB` (bands), `--surface-raised #F8F6F0`, `--foreground #14130F` (ink), `--muted #5A574D` (secondary text, must be >= 4.5:1 on canvas), `--border #D3CEBF` (hairline), `--rule #14130F` (strong rule), accent `--brand-primary #B93511` (signal vermilion, text/links, >= 4.5:1 on canvas), `--brand-primary-action #C93A14`, `--on-primary #FFFFFF`.
Dark "ink": `--canvas #0E0E0C`, `--surface #161614`, `--surface-raised #1D1D1A`, `--foreground #EDEAE0`, `--muted #A39F93`, `--border #2B2A26`, `--rule #EDEAE0`, `--brand-primary #FF7A4D`, `--brand-primary-action #FF6A3D`, `--on-primary #14130F`.
Code specimens are inverted in light mode (ink background `#14130F`, text `#EDEAE0`) and `#1B1B18` in dark; syntax colors muted, accent used for numbers/strings sparingly.
Selection color: accent at 25%.

## Typography
- Display: **Instrument Serif** (regular + italic) via `next/font/google` for h1, h2, big numbers, wordmark. Sizes: h1 `clamp(3rem, 7.5vw, 6.25rem)` line-height 1.0, letter-spacing -0.02em; h2 `clamp(2rem, 4vw, 3.25rem)` line-height 1.05.
- UI/body: **Geist** (sans), 16px/1.65 body; h3 18px 600.
- Data/labels/code: **Geist Mono**; labels 12px uppercase tracking 0.08em; `font-variant-numeric: tabular-nums` on all numbers.
- Reading measure: 68ch max for prose.

## Layout system
- Page max width 1200px, side padding 20px mobile / 32px tablet / 48px desktop.
- Section: top border 1px `--rule` (strong) for major sections, `--border` for minor; vertical padding 72px desktop / 48px mobile; margin label column as above.
- Hero background: faint ledger ruling (horizontal lines every 32px at ~5% ink); only in the hero.
- Buttons: rectangular, 2px radius, 44px tall, mono 13px uppercase labels; primary = solid ink (inverts in dark) with accent on hover; accent button only for the single hire CTA; secondary = 1px ink outline. Links: underlined, 2px offset, accent on hover.
- Lists of things (packages, docs, roadmap, blog) are **tables/rows** with hairline separators: name in mono, description, right-aligned meta (version, counts), full-row hover with underline; never cards.

## Shell
- Header (not sticky), 64px: left wordmark `Eristack` in Instrument Serif italic 24px + small mono `by Erista`; center-left nav in Geist 14px (Docs, Agents, Philosophy, Blog, Community, Roadmap); right: `EN / ID` text switch, theme toggle (text `Light/Dark`), and `Work with Erista ->` as the single accent text-button. Bottom rule 1px strong. Mobile: menu button opens a full-width sheet list.
- Footer: giant wordmark (serif, 12vw, low contrast), then 4 link columns in mono labels, a rule, `Built by Erista`, copyright. 

## Home (hierarchy, top to bottom)
1. **Hero**: label `Open source / TypeScript`; h1 (serif, huge, left-aligned, spans 9 cols): "The boring parts of business software, done once and done right." Below: one-line sub (max 56ch), two buttons (Get started [primary], View on GitHub [outline]). Under the fold-line a **ledger strip**: four facts as `16 packages ..... 260 entry points ..... 383 doc pages ..... 113 agent skills` with dotted leaders (CSS), mono, tabular. Right/below: **Specimen "Fig. 1"**: inverted code block `money.ts` plus a small ledger table of the result (Net 120.00 / Tax 11% 13.20 / Total 133.20 USD; allocate /3 = 44.40 + 44.40 + 44.40).
2. **01 - The problem**: serif h2 "Every ERP team rebuilds the same ledger math." + paragraph in col 4-9; then a two-up comparison, `Common` vs `Eristack`, as two specimens separated by a vertical rule (not cards).
3. **02 - What we hold ourselves to**: the four targets as a 4-row definition list (number, name in serif 28px, description), separated by hairlines; no boxes.
4. **03 - Packages**: a table of all 16 (name mono, one-line description, version, entry points, arrow), sorted as in data; header row in mono labels. This replaces the card grid.
5. **04 - For agents**: split layout: left serif statement, right a specimen with the intent command and the llms.txt path.
6. **05 - Work with us**: full-width inverted band (ink background): serif statement "Want this level of care in your product?" + accent button (ContactCta) + secondary text link "Sponsor or contribute". This is the single loud call to action.

## Other pages (same system)
- Philosophy: four tenets as large numbered serif statements in a single column with margin numerals; tradeoffs as a ruled table.
- Agents: three entry points as three ruled rows; the prompt as a specimen.
- Blog: list as rows (date mono left, title serif 28px, description, tags); article page single column 68ch, serif h1, drop caps not needed.
- Docs: sidebar as plain indented list with mono group labels and an ink bar for the current page; content 68ch; headings serif; tables ruled; inline code mono on `--surface`; code blocks as specimens; a quiet on-this-page rail on the right at >= 1280px.
- Community / Work with us / Roadmap / Merch: rows and definition lists, margin labels; no card grids; roadmap as a ruled table (priority, id, title, kind, package).
- 404: giant serif "404" and one sentence.

## Accessibility
Contrast >= 4.5:1 for text, 3:1 for UI; focus ring 2px accent with 2px offset; skip link stays; hit targets >= 44px; heading order intact; `prefers-reduced-motion` honored.

## Out of scope
New copy (reuse the existing messages), new routes, data layer changes.
