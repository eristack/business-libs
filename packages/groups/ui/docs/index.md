---
title: "@eristack/ui"
description: Group package for the ERP UI stack — consume by subpath only.
---

# @eristack/ui

Twelve members, one install. Import by subpath; there is no root export.

| Subpath | Purpose |
| --- | --- |
| `./command-palette` | Headless palette state + dialog shell |
| `./design-system` (+ `/react`, `/tokens.css`) | Erista CSS vars, Tailwind preset, density |
| `./doc-shell` | Document detail page chrome |
| `./feedback` (+ `/react`) | Busy lock and action sequences |
| `./filter-builder` | Filter chip bar + sheet chrome |
| `./form-ui` | Money, percent, timestamp form controls |
| `./line-grid` | QUPS line grid + recalc hook |
| `./list-shell` | List page layout + query banners |
| `./master-detail` | Two-pane picker layout |
| `./multitab` (+ `/react`, `/react/tanstack`) | Multi-tab workspace |
| `./policy-ui` | RBAC/PBAC gate components |
| `./spreadsheet-operator` (+ `/react`, `/react/virtual`) | Excel-like grid keyboard machine |
| *(cross-cutting)* | [TanStack integrations](./tanstack-integrations.md) — optional Hotkeys / Pacer / Virtual subpaths |

## Member docs

- [Command palette](./command-palette/index.md)
- [Design system](./design-system/index.md)
- [Doc shell](./doc-shell/index.md)
- [Feedback](./feedback/index.md)
- [Filter builder](./filter-builder/index.md)
- [Form UI](./form-ui/index.md)
- [Line grid](./line-grid/index.md)
- [List shell](./list-shell/index.md)
- [Master detail](./master-detail/index.md)
- [Multitab](./multitab/index.md)
- [Policy UI](./policy-ui/index.md)
- [Spreadsheet operator](./spreadsheet-operator/index.md)
- [TanStack integrations](./tanstack-integrations.md)

## Skills

Load `@eristack/ui#<skill>` — see each member doc or `skills/` in this package.