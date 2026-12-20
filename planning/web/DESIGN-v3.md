# Web design v3: "Normal, with a signature" (supersedes the visual layer of DESIGN.md)

Feedback on The Ledger: too eccentric (serif display, paper colours, dotted leaders, ruled everything, mono uppercase labels). Reference: erista.id is dark-first, one clean sans (Inter), pill buttons, rounded squircles, a faint rounded-square grid, blue glow. Eristack should feel like a sibling: conventional modern developer-site layout, familiar patterns (cards, pills, sidebar docs), with a few signature touches.

Structure, routes, copy and components from DESIGN.md stay. Only the visual language changes.

## Language
- Dark is the default theme (class `dark` on html by default, toggle keeps light; light is a clean white/grey sibling). Contrast AA still enforced.
- Fonts: Geist (sans, all text and headings, weight 500-600, tight tracking -0.03em on large) and Geist Mono (code and small tags only). Drop Instrument Serif entirely.
- Radius: controls 10px, cards/panels 16px, buttons pill (9999px, like erista), code blocks 14px. Soft 1px borders; subtle shadows allowed on raised overlays only.
- Palette dark: canvas #0B0B0D, surface #131316, raised #1A1A1F, border #27272D, fg #F5F3EC (warm cream, echoes Erista), muted #A3A3AD, accent text #7FA0FF, action fill #3B63F0 (white text), glow rgba(59,99,240,.35). Light: canvas #FFFFFF, surface #F6F6F4, raised #FFFFFF, border #E6E5E0, fg #0E0E12, muted #5B5B66, accent text #2646D6, action #2D55E8. Adjust only if contrast script fails.
- Hierarchy: hero h1 very large (clamp 44-96px) tight sans; section titles 32-44px; eyebrow labels small sentence-case muted, NOT uppercase mono.
- Layout: centred or left-aligned hero with generous space, standard 12-col container max 1152px, cards in 2-3 column grids for packages/principles/posts/work, rows for lists where natural. Normal nav: logo left, links, locale/theme, pill CTA right.

## Signature touches (the unique part, keep tasteful)
1. Stack-grid background: a faint grid of rounded squares (echo of Erista) fading out, in hero and final CTA only. CSS only.
2. Live ledger panel in the hero: the Money code beside a result card that looks like a receipt (net, tax, total, allocation) with tabular mono numbers and a soft blue glow beneath.
3. Layer chips on package cards: small coloured dot + group name (primitives, business, runtime, access, ui...) so the 16 packages read as a stack.
4. Subtle gradient glow (blue) bottom of CTA band; keep everything else flat.
Nothing else decorative.

## Do NOT
No serif, no paper-beige, no dotted leaders, no all-caps mono eyebrows, no hairline-only ruled tables as the main device, no heavy shadows, no emoji.
