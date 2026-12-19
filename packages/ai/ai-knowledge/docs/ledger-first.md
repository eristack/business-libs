---
title: Ledger-first apps (cashbook / household GL)
description: Canonical guide for personal finance and cashbook products that post journals to @eristack/financial-ledger — not document-with-lines ERP.
---

# Ledger-first apps (cashbook / household GL)

**Canonical guide** for personal finance and cashbook products that post journals to `@eristack/business/financial-ledger` — not document-with-lines ERP. Load: `@eristack/ai-knowledge#ledger-first`.

## When to use

- Chart of accounts → journal lines → balanced postings → hash-chained ledger
- Value dates as `@eristack/primitives/timestamp` wall locals (`asInstant` at API boundaries)
- Fiscal periods via `@eristack/primitives/fiscal-calendar` (`createCalendarYearCalendar` bootstrap)
- Optional multi-currency reporting with `@eristack/primitives/money` — never JS float literals

## When not to use

- Job/cost sheet/commercial invoice with QUPS lines → `#document-lines-erp` instead
- Warehouse FIFO/LIFO → add stock/valuations only when goals say inventory
- `@eristack/business/qups` as the spine — ledger apps do not start from line pricing calculators

## Spine load order

1. `@eristack/ai-knowledge#ledger-first` (this file)
2. `@eristack/business#financial-ledger-core` + `/drizzle` for production store
3. `@eristack/primitives#money-ledger` — round at boundaries, allocate splits
4. `@eristack/primitives#timestamp-core` — wall value dates + `asInstant()` on writes
5. `@eristack/primitives#fiscal-calendar-core` — `findPeriodForDate` / `assertPeriodOpen`
6. `@eristack/runtime/epoch#epoch-core` — one epoch key per aggregate (accounts, transactions); bump after writes
7. `@eristack/access/jwt-auth` + `@eristack/access/rbac` when the app has login

## Masters vs documents

**Masters** (accounts, categories, instruments, partners in a cashbook) are app-owned CRUD + epoch bump — not `@eristack/access/pbac` document graphs or `@eristack/business/opinion` PATCH `/:id/:action` workflows.

Reserve `@eristack/business/doc-transitions` / `@eristack/access/pbac` for true documents (invoices, journals as documents if you model them that way).

## TanStack Query + epoch

- One epoch scope per aggregate root (e.g. `household.accounts`, `household.transactions`).
- After a successful write: `await epoch.bump(scope)` then invalidate Query keys that depend on that scope.
- Do not add a React Query adapter package — use existing `resolveCachePolicy` / client invalidation lists.

## Express 5 + REST

Mount `@eristack/runtime/rest` with `mountExpressRest(app, { router, mountPath: "/api" })` — dispatch middleware, not splat `*`. See `@eristack/runtime/rest/express`.

## JWT + Vite dev

Login is **`POST /auth/login`** (not under `/api`). Proxy both `/auth` and `/api` in Vite — see `@eristack/access/jwt-auth` dual-target doc.

## Chart posting tree (roadmap)

Multi-level chart-of-accounts posting trees (parent/child rollups) stay **app-owned** until a dedicated capability ships. Use flat account headers + posting leaves today; track product asks via maintainer tickets — do not block cashbook MVP on a new package.

## recommend() goals

```ts
recommend(["household ledger", "cashbook", "journal posting"]);
loadPlan(recommend(["personal finance"], { product: undefined }));
```

For forwarding/document ERPs use `recommend(goals, { product: "document-lines-erp" })` to suppress default stock/GL recipes.

## Related

- [document-lines-erp](./document-lines-erp.md) — QUPS document spine (different product)
- [http-errors](./http-errors.md) — map `PeriodMissingError` / fiscal denies
- `@eristack/primitives/fiscal-calendar` — `createCalendarYearCalendar`, `PERIOD_MISSING_CODE`
