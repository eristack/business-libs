# Web design: "The Ledger" (whole-site contract)

Supersedes every visual decision in PLAN.md. Routes, i18n, data layer and copy stay. Look, hierarchy, layout and components are new, for the whole site at once. Nothing is "proved on Home then adapted": every page below is specified here, and all of it is built against the same primitives.

Visual reference: `planning/web/design-board.html` (open in a browser; light and dark, desktop and mobile).

## 1. Why this direction
Eristack's subject is ledgers, money and boring correctness. The site should read like a well-made engineering document or ledger book, not a SaaS landing page. Real code, real numbers and rules (lines) are the imagery. It must be distinct from erista.id (dark, agency) while sharing its plain, confident tone.

Failures of the old design, never to be repeated: grids of equal-weight rounded cards on every page; grey-blue canvas with Inter and emerald (the default template look); centered boxy composition; decoration with no meaning; no leading element on any screen.

## 2. Principles
1. **Rules, not boxes.** Hairlines and whitespace structure the page. No card grids anywhere. Radius at most 2px. No shadows, gradients, decorative icons or stock imagery.
2. **One loud thing per screen.** A huge serif headline, or one specimen. Everything else is quiet.
3. **Data is the decoration.** Numbers, code, tables, versions, tabular figures.
4. **Editorial grid.** 12 columns; sections carry a left margin label (`01 / The problem`) with content to its right.
5. **Honest motion.** Color and underline transitions only (120ms); reduced motion respected.
6. **Same quality in dark.** Dark is a first-class theme, not an inversion afterthought.

## 3. Tokens
CSS variables in `src/styles/tokens.css`; existing semantic names are kept so legacy components keep compiling while they are replaced.

| Role | Light "paper" | Dark "ink" |
|---|---|---|
| `--canvas` page | `#F3F0E8` | `#0E0E0C` |
| `--surface` bands, inline code | `#EAE6DB` | `#161614` |
| `--surface-raised` | `#F8F6F0` | `#1D1D1A` |
| `--foreground` ink | `#14130F` | `#EDEAE0` |
| `--muted` secondary text | `#5A574D` | `#A39F93` |
| `--border` hairline | `#D3CEBF` | `#2B2A26` |
| `--rule` strong line | `#14130F` | `#EDEAE0` |
| `--brand-primary` accent text/links | `#B93511` | `#FF7A4D` |
| `--brand-primary-action` accent fill | `#C93A14` | `#FF6A3D` |
| `--on-primary` | `#FFFFFF` | `#14130F` |
| `--specimen-bg` code panel | `#14130F` | `#1B1B18` |
| `--specimen-fg` | `#EDEAE0` | `#EDEAE0` |
| `--band-bg` inverted band | `#14130F` | `#EDEAE0` |
| `--band-fg` | `#F3F0E8` | `#0E0E0C` |

Contrast (verified): ink/canvas 16.3, muted/canvas 6.4, accent/canvas 5.2, accent/surface 4.7 (light); 16.1, 7.3, 7.5, 7.0 (dark). White on accent fill 5.1; ink on dark accent fill 6.5. Selection: accent at 25%.
Spacing scale: 4 8 12 16 24 32 48 72 112. Radius: 0 or 2px only. Breakpoints: sm 640, md 768, lg 1024, xl 1280.

## 4. Typography
- **Instrument Serif** (400, italic available) `--font-serif`: h1, h2, big numerals, statements, wordmark.
- **Geist** `--font-sans`: body, UI, nav, h3.
- **Geist Mono** `--font-mono`: labels, data, code, versions, buttons.

| Token | Spec |
|---|---|
| display-xl (h1) | serif, `clamp(3rem, 7.5vw, 6.25rem)`, lh 1.0, ls -0.02em |
| display-l (h2) | serif, `clamp(2rem, 4vw, 3.25rem)`, lh 1.05, ls -0.015em |
| display-m | serif 28-36px, lh 1.15 (statements, row titles) |
| title (h3) | sans 18px/1.4 600 |
| body | sans 16px/1.65; prose measure max 68ch |
| small | sans 14px/1.5 |
| label | mono 12px uppercase ls 0.08em, muted |
| data | mono 13px, `font-variant-numeric: tabular-nums` |
| code | mono 13.5px/1.7 |

Indonesian runs 15-25% longer: nothing may truncate or assume a fixed width; labels wrap; nav collapses to the menu below `lg`.

## 5. Layout system
- Page max 1200px; side padding 20 / 32 / 48 (mobile / md / lg+). Grid: 12 columns, 24px gutter (16 mobile).
- `Section`: top rule (strong for major, hairline for minor); padding 72px desktop / 48px mobile; at `lg+` margin label in cols 1-3, content cols 4-12; stacked below `lg`.
- `PageHeader` (every non-home page): label, h1 (display-xl or display-l by page), lede (max 56ch, muted), optional meta row; bottom strong rule.
- Hero ruling: faint horizontal lines every 32px (~5% ink) on the Home hero only.
- Rows beat cards: lists of things are ruled rows/tables with right-aligned meta and full-row hover underline.

## 6. Component inventory (props contracts)
All in `src/components/ui/` unless noted. Server components by default.
- `Button` variants `primary` (solid ink; inverts in dark) | `accent` (vermilion; ONLY the hire CTA) | `outline` (1px ink) | `link`; sizes `md` (44px) / `sm` (36px); mono 13px uppercase; `asChild`. Hover: primary turns accent; outline fills ink.
- `Badge`: mono 11px, 1px border, square. `Separator`/`Rule`: `<Rule strong?>`.
- `Container`: max 1200 + paddings. `Section({ label?, strong?, tone?: "default" | "inverted", id?, children })`.
- `PageHeader({ label, title, lede?, size?: "xl" | "l", meta?: ReactNode })`.
- `LedgerStrip({ items: { label, value }[] })`: items joined by dotted leaders, mono, tabular. At `lg+` one horizontal line (value in serif 34px then label, dotted leader between items). Below `lg` it becomes stacked rows: label left, dotted leader, serif value right.
- `DataTable`: composable pieces `Table`, `THead`, `TRow({ href? })`, `TCell({ priority?: "high" | "low" })`; low-priority cells hidden below `md`; mobile rows stack. Row hover underlines the primary link.
- `DefinitionList({ items: { term, body, aside? }[], numbered? })`: numeral/term left, body right, hairline between.
- `Specimen` (replaces CodeBlock look): `Specimen({ code, lang, caption?, copy? })` inverted panel, caption `Fig. N / name` mono above, square, 1px border, horizontal scroll, text-button copy.
- `Callout({ kind: "note" | "warning" | "tip" })`: left 2px ink bar, mono label, no colored fills.
- `Prose` (class `.prose-docs`, `src/styles/prose.css`): the markdown typography for docs and blog (section 8).
- `SiteHeader`, `MobileMenu`, `LocaleSwitch`, `ThemeToggle`, `SiteFooter`, `ContactCta`, `Breadcrumbs`, `DocsSidebar`, `OnThisPage`, `DocsPager`.

## 7. Shell
- **Header** (not sticky), 64px, bottom strong rule. Left: wordmark `Eristack` (serif italic 24px) + mono `by Erista`. Then nav (sans 14px): Docs, Agents, Philosophy, Blog, Community, Roadmap. Right: `EN / ID` text switch, theme text toggle, `Work with Erista ->` (accent text-button, the single accent control in the header). Below `lg`: wordmark + `Menu` button opening a full-width sheet with big serif links, the language/theme controls and the CTA.
- **Footer**: giant low-contrast serif wordmark (12vw), four mono-labelled link columns (Product: Docs, Agents, Roadmap; Company: Philosophy, Blog, Community, Work with us; Open source: GitHub, npm, Contributing; Misc: Merch, llms.txt, RSS), strong rule, `Built by Erista`, copyright.
- **Skip link**, landmarks, focus ring 2px accent offset 2px (existing behavior stays).

## 8. Markdown prose (docs and blog)
h2 serif 32px, margin-top 56px, margin-bottom 16px; h3 sans 20px 600; h4 label style. Paragraph 16/1.7, lists with mono markers, nested spacing 8px. Inline code: mono 0.9em on `--surface`, 2px radius, 2px 5px padding. Links: accent, underline offset 2px. Blockquote: Callout look (2px ink bar, muted). Tables: strong top/bottom rule, hairline rows, header mono caps, horizontal scroll wrapper. `hr`: strong rule with 48px margin. Fenced code: `Specimen`. Heading anchors on hover (mono `#`). Images: bordered, max width.

## 9. Pages
Each page: layout, hierarchy, content mapping (existing message keys are reused; new labels added).

**Home**
1. Hero (ruling background): label `Open source / TypeScript / by Erista`; h1 display-xl spanning 9 cols; sub (56ch); buttons `Get started` (primary), `View on GitHub` (outline). Ledger strip: packages / entry points / doc pages / agent skills from `siteData.stats`. Specimen `Fig. 1 / money.ts` with the money example and a ruled result table: Net 120.00, Tax 11% 13.20, Total 133.20 USD, Allocate /3: 44.40 + 44.40 + 44.40.
2. `01 / The problem`: display-l statement, paragraph (cols 4-9), `Common` vs `Eristack` specimens side by side divided by a vertical rule.
3. `02 / What we hold ourselves to`: numbered DefinitionList of the four targets (numeral serif 48, term display-m, body).
4. `03 / Packages`: DataTable of all packages: name (mono), description (one line), version, entry points (`subpaths.length`), arrow; rows link to docs.
5. `04 / For agents`: split: display-m statement left; right a Specimen with the `intent load` command and a ledger strip with the skills count and `llms.txt` link.
6. Closing inverted band: display-l "Want this level of care in your product?", accent `ContactCta`, text link `Sponsor or contribute` to `/community`. The single loudest element after the hero.

**Philosophy**: PageHeader (xl). `01 / Beliefs`: four statements, each a row with a serif numeral (64px, muted) in the margin column, statement display-m 36px and body 56ch, hairlines between. `02 / Tradeoffs`: ruled DataTable (title | body). Closing band as Home.

**Agents**: PageHeader (l) with the stat line. `01 / Entry points`: three ruled rows: name (mono) / description / action (link or inline command). `02 / A prompt you can paste`: full-width Specimen with copy. `03 / Humans welcome too`: one paragraph and a `Read the docs` primary button.

**Docs hub** (`/docs`): PageHeader (xl, "Documentation."). One ruled block per package: name serif 32 + version mono (cols 1-3), description and sub-library mono links wrapped inline (cols 4-9), meta right (page count, npm link). No cards.

**Docs package index**: PageHeader (package name serif xl, description), install Specimen (`pnpm add`), ruled meta row (version, pages, skills, npm, GitHub). Sub-libraries as a DataTable (name mono | title and description | pages count). Overview markdown below as Prose.

**Docs page**: at `xl` three columns: sidebar 264px | content (68ch) | on-this-page rail 200px; at `lg` two columns (no rail); below `lg` content only with a `Contents` button opening a sheet. Breadcrumb mono 12px. Title display-l serif, description lede, meta row (version, `Edit on GitHub` and `View as markdown` as text links). Sidebar: `All packages` link, package name serif 22, groups as `<details>` with mono caps summary and `+ / -` marker, current page marked by a 2px ink bar and ink text, others muted. Pager: two ruled rows prev / next with serif titles.

**Blog list**: PageHeader (xl, "Writing."). Rows: date (mono, cols 1-3), title serif 32 + description (cols 4-10), tags and `English only` badge (cols 11-12); hairlines; hover underlines the title.
**Blog post**: single column 68ch; label (first tag), h1 display-xl, lede, meta (date / author), Prose body, end rule with `Back to blog`.

**Community**: PageHeader (l). `01 / Ways to help`: DefinitionList (Star and share, Contribute, File a clear ticket, Sponsor or partner) with an action link in the aside column. `02 / Who is behind it`: two rows (Erista as steward, maintainer) with role in mono. `03 / Support`: ruled DataTable of the three tiers (tier | what you get as a compact list | action). Merch teaser as a single quiet row.

**Work with us**: PageHeader (xl). `01 / What Erista builds`: six ruled rows (name display-m 28 | one-line description). `02 / How an engagement works`: four ruled columns with serif numerals 48 (stacks vertically on mobile). `03 / Why trust it`: ledger strip of real numbers (packages, doc pages, skills) plus the three honest statements. Closing inverted band with the accent CTA and `erista.id` link.

**Roadmap**: PageHeader (l). `01 / Principles`: five numbered rows. `02 / Open work`: ruled DataTable (priority | id mono | title | kind badge | package), a strong rule between priority groups, footnote that it is generated from the backlog.

**Merch**: PageHeader (l) + one sentence + button to `/community`; `noindex`.
**404 / error**: giant serif `404` or `Error`, one sentence, two text links.
**OG image**: paper background, serif wordmark, vermilion rule, tagline, `by Erista`.

## 10. Implementation architecture
- Styles split into `src/styles/{tokens,base,utilities,prose,specimen}.css`, imported by `globals.css` (tokens, base typography, `.ledger-ruling`, `.leader`, `.section-label`, `.rule-strong`, `.prose-docs`, `.specimen`).
- Messages split by area so workstreams do not collide: `messages/{en,id}/{common,home,philosophy,agents,docs,blog,community,work,roadmap,errors}.json`, merged in `src/i18n/request.ts`; `scripts/check-messages.mjs` checks parity per file and key set.
- Delete all superseded components in the same change that replaces them (`src/components/home/*`, `community/*`, `work/*`, `roadmap/*`, old docs chrome); no dead code left.
- Contrast test updated to the new palette and run in `pnpm test`.

## 11. Execution (one design, dependency-ordered build)
- **W0 (done by Claude, now):** this contract, the design board, the font and token verification.
- **W1 Foundation (one Composer run):** `src/styles/*`, fonts, messages split, every primitive in section 6, shell (header, footer, menu, switches, CTA), contrast script.
- **W2 Pages (four Composer runs in parallel, disjoint files and message files):** (a) Home + Philosophy + Agents; (b) Docs: hub, package index, page, sidebar, rail, pager, prose; (c) Blog + Community + Work with us + Roadmap + Merch; (d) 404, error, OG image, markdown Callout/anchor plugins, cleanup of superseded components.
- **W3 Integration (Claude):** build; crawl all routes; screenshot matrix (every route x en/id x light/dark x 1280 desktop / 390 mobile in a true-width iframe); contrast; heading order; Indonesian overflow check; fix list sent back as corrections; final polish round.

Acceptance: `pnpm check:all` green; zero 404s in crawl; every route reviewed in the screenshot matrix; no card grids, shadows or radius over 2px anywhere (grep-enforced); delegation log updated.

## 12. Risks
- Taste risk: mitigated by the design board before any build; a change of direction costs one board edit, not a rebuild.
- Parallel runs in one checkout: disjoint file ownership, per-area message files, typecheck noise from other areas ignored by each run, one integrator (Claude) commits.
- Font loading: three Google fonts; use `display: swap` and subsets `latin` only.
- Rollback: every workstream is its own commit; revert range back to `76b59842` restores the previous design.
