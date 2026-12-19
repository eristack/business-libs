---
title: Overview
description: Headless busy lock and confirm-run-success sequencing for ERP shells
---

# @eristack/ui/feedback

Headless **busy counter** and **action sequence** helpers. The app paints the lock dialog, top progress bar, confirm modal, and toasts.

Pair HTTP error disposition with `@eristack/runtime/store/express` `createErrorCatalog` (see `@eristack/ai-knowledge#http-errors`).

| Subpath | Use |
| --- | --- |
| `@eristack/ui/feedback` | `createBusy`, `runFeedbackSequence`, `createProgressObserver` |
| `@eristack/ui/feedback/react` | `BusyProvider`, `useBusyState`, `useBusyHandle` |

Getting started: [getting-started](./getting-started.md).


