---
title: TanStack integrations
description: Which TanStack libraries @eristack/ui uses, on which subpaths, and why each is optional.
---

# TanStack integrations

`@eristack/ui` keeps framework-heavy TanStack pieces on **optional subpaths** so apps that only need tokens or shells do not install extra peers.

| TanStack package | Where in `@eristack/ui` | Why |
| --- | --- | --- |
| **TanStack Router** | `multitab/react/tanstack` | URL-owned multitab workspace (`MultitabRouterProvider`). |
| **TanStack Query** | Documented alongside multitab dirty-tab helpers; apps wire query clients themselves. |
| **TanStack Form** | Recipes in `form-ui` docs (money/percent fields); no Form peer on the package. |
| **TanStack Hotkeys** | `command-palette/hotkeys` | Global Mod+K (configurable) for `useCommandPalette` without hand-rolled `keydown` listeners. |
| **TanStack Pacer** | `form-ui/pacer` | Debounced server search for `SearchableSelect` (`debounceMs`; `0` = immediate). |
| **TanStack Virtual** | `spreadsheet-operator/react/virtual` | Virtualized line/grid bodies with keyboard scroll-sync to the spreadsheet operator's active row. |

## Install peers you use

```bash
pnpm add @eristack/ui @tanstack/react-hotkeys @tanstack/react-pacer @tanstack/react-virtual react
```

Only add the TanStack packages for the subpaths you import. See each member doc:

- [Command palette → Hotkeys](./command-palette/index.md#tanstack-hotkeys)
- [Form UI → Pacer](./form-ui/index.md#tanstack-pacer)
- [Spreadsheet operator → Virtual rows](./spreadsheet-operator/index.md#tanstack-virtual)