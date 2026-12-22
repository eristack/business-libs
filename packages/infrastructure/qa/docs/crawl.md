---
title: Crawl
description: Breadth-first same-origin crawl — crawl(page, options), never clicks, deny list, route shapes, session loss, soft failures, and crawl.json.
---

# Crawl

`crawl(page, options?)` walks the app breadth-first from `start` (default `/`). Call it from a Playwright test. It returns a `CrawlReport` (`pages: { url, shape, status }[]`) and attaches `crawl.json` to the test.

```ts
import { crawl, test } from "@eristack/qa/playwright";

test("crawl", async ({ page }) => {
  await crawl(page, {
    start: "/",
    routes: ["/settings"],
    maxPages: 100,
    skeleton: false,
  });
});
```

## Navigation

The crawl **never clicks or submits**. It only calls `page.goto(url, { waitUntil: "load" })`, then waits for `networkidle` with a 3 second timeout and continues if that times out (SPAs render links late).

Timeout for the test is raised to at least `maxPages * 10_000` ms.

## Links

From each page it reads `a[href]`, resolves to absolute URLs, and keeps same-origin `http`/`https` only. Hash and query are dropped. Skipped: `mailto:`, `tel:`, `javascript:`, `data:`, hash-only hrefs, `download` links, and file extensions (`.pdf`, `.csv`, `.xlsx`, `.zip`, images, office files, and similar).

Default deny, case-insensitive on the pathname: `logout|signout|sign-out|delete|remove|destroy`. Pass `deny` to replace that regex.

`routes` seeds extra paths that links never reach (button-only screens). Those paths are still opened with `goto`.

## Route shapes

Numeric, UUID and long-hex path segments become `:id`. At most `perShape` URLs (default `1`) are visited per shape, so a list of thousands of records is one page.

## Checks per page

Soft-fail (`expect.soft`) so one run lists every broken page:

- Navigation threw
- Document status ≥ 400
- `body.innerText.trim()` shorter than 20 characters (blank page)
- Guard issues collected since this navigation: console errors (except `Failed to load resource`), `pageerror`, responses ≥ 500, minus `allow`

Example: `"/invoices/:id: console error: Cannot read properties of undefined (reading 'total')"`.

## Session loss

If a URL that is not the login path lands on the login path, the crawl throws `session lost at <url>` and stops. Default `login` is `/login`. Trailing slashes are ignored; a `.html` suffix on the landed path also counts as the login page.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `start` | `"/"` | First URL |
| `routes` | `[]` | Extra seed paths |
| `maxPages` | `100` | Stop after this many visits |
| `perShape` | `1` | Visits per route shape |
| `deny` | logout/delete pattern | Skip matching pathnames |
| `allow` | `[]` | Guard patterns for this crawl |
| `skeleton` | `false` | Run `expectSkeleton` per visited shape |
| `login` | `"/login"` | Path that means the session is gone |

Skeletons: [Skeletons](./skeletons.md).
