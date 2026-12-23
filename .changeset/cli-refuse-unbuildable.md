---
"@eristack/cli": patch
---

Refuse answers the CLI cannot build, and fix the generated apps

- `plan` and `init` now refuse accounting, inventory, payments, messaging and files together with `tenancy=schema-per-tenant` or `sibling=other`. They used to accept these and then crash or write an app that did not compile.
- They also refuse an app without the documents module. The API is built around it, so the result did not compile.
- `eristack add tenancy` keeps the routes and guards of the layers you already have. It used to replace `apps/api/src/app.ts` and drop them, including the ABAC check on documents. If you ran `add tenancy` on an app with a sign-in extra, ABAC or React, compare that file with a fresh `init`.
- `PATCH /documents/:id` takes the step (`action`), and the domain decides the status. Before, the API saved whatever `status` the client sent without a rule check, and Submit in the web app changed nothing. The route now also needs `documents.write`. In an existing app, replace that handler with the one from a fresh `init`.
- Generated Nest apps no longer serve `/doc-number/formats` and `/doc-number/preview`. Those routes had no sign-in check, so anyone could change the document number pattern. In an existing Nest app, remove `DocNumberModule` from `apps/api/src/app.module.ts`, or pass `controller: false`.
- Nest apps limit every `/auth` route to 30 calls a minute per address, like the Express apps. Only `/auth/register` had a limit.
- Generated React apps no longer loop when someone opens a page signed out. The list and the redirect to `/login` kept replacing each other's address until React stopped them. In an existing app, copy the root route in `apps/web/src/router.tsx` from a fresh `init`: it looks at the matched route, not at the address. The browser tests now cover it.
- Nest apps answer 401 and 403 as `{ error: { code, message } }`, like every other error. In an existing Nest app, copy `apps/api/src/domain-error.filter.ts` from a fresh `init`.
- Output longer than 64 KB is complete when you pipe it.
- The Postgres migration creates `doc_number_formats.id` as `text`, like the package.
- With ABAC, the example policy closes published and cancelled documents. It used to look for a `locked` status that no document can have.
- Magic link and messaging can be chosen together. Both declared the comms tables.
- Nest apps compile with two or more sign-in extras, and with API keys on a multi-tenant app. `apps/api/src/app.ts` imported `JWT_AUTH`, `APP_DATABASE` or `tenantOf` twice.
- In multi-tenant React apps, sign-in works through the Vite dev server and preview. The proxy now keeps the host, which is where the API reads the tenant. In an existing app, set `changeOrigin: false` on the proxy entries in `apps/web/vite.config.ts`.
- Generated Nest apps throw the boot error instead of aborting the process without a reason.
- The generated Playwright spec passes on Backseat-first apps.
- New preset `all-modules-single-tenant`.
- `planAddOverlay` needs `installedLayers`: the layers the app already has.
