# W8 — Vendor-subpath audit (comms, payment-manager, file-manager)

Method: **FACT** — read-only inspection of `packages/service/*/src/**` and existing `dist/`; no build or install. Sizes from `python3` byte sums of `*.js` / `*.cjs` under each subpath folder (`.map` / `.d.ts` reported separately). `du -sk` on sample dirs matches folder totals including side files (e.g. sendgrid **44** KB, s3 **40** KB).

## @eristack/comms

| vendor subpath | SDK imported? (which) | plain HTTP? | root-port impl file | ESM KB | CJS KB | R-a | R-b | R-c | R-d |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- | --- |
| sendgrid | No | Yes (`postJson` → SendGrid REST) | `src/sendgrid/driver.ts` | 2.5 | 4.4 | yes | yes | yes | yes |
| postmark | No | Yes | `src/postmark/driver.ts` | 1.5 | 3.4 | yes | yes | yes | yes |
| mailgun | No | Yes | `src/mailgun/driver.ts` | 1.6 | 3.5 | yes | yes | yes | yes |
| resend | No | Yes | `src/resend/driver.ts` | 2.4 | 4.3 | yes | yes | yes | yes |
| twilio | No | Yes | `src/twilio/driver.ts` | 3.4 | 5.4 | yes | yes | yes | yes |
| vonage | No | Yes | `src/vonage/driver.ts` | 1.4 | 3.3 | yes | yes | yes | yes |
| meta-whatsapp | No | Yes | `src/meta-whatsapp/driver.ts` | 2.7 | 4.6 | yes | yes | yes | yes |

**ESM/CJS files counted (per subpath):** `dist/<vendor>/index.js`, `dist/<vendor>/index.cjs` only (each entry re-exports bundled driver code; shared chunks live at `dist/chunk-*.js`, outside the vendor folder — **FACT** `packages/service/comms/dist/sendgrid/index.js:1-4`). Side (`.map` + `.d.ts`) totals per subpath: sendgrid 12.9 KB, postmark 9.3 KB, mailgun 10.0 KB, resend 12.9 KB, twilio 17.5 KB, vonage 9.3 KB, meta-whatsapp 14.1 KB.

### Non-relative imports by vendor source file

| subpath | file | import | kind |
| --- | --- | --- | --- |
| sendgrid | `driver.ts` | `../core/errors.js`, `../core/types.js`, `../drivers/fetch-json.js` | relative only |
| sendgrid | `index.ts` | `./driver.js` | relative only |
| postmark | `driver.ts` | same pattern as sendgrid | relative only |
| postmark | `index.ts` | `./driver.js` | relative only |
| mailgun | `driver.ts` | same pattern | relative only |
| mailgun | `index.ts` | `./driver.js` | relative only |
| resend | `driver.ts` | same pattern | relative only |
| resend | `index.ts` | `./driver.js` | relative only |
| twilio | `driver.ts` | `node:crypto`; `../core/*`, `../drivers/fetch-json.js` | node builtin; relative |
| twilio | `index.ts` | `./driver.js` | relative only |
| vonage | `driver.ts` | relative only | relative only |
| vonage | `index.ts` | `./driver.js` | relative only |
| meta-whatsapp | `driver.ts` | relative only | relative only |
| meta-whatsapp | `index.ts` | `./driver.js` | relative only |

**HTTP evidence (plain `fetch` via `postJson`):**

- sendgrid — **FACT** `packages/service/comms/src/sendgrid/driver.ts:24` — `postJson("https://api.sendgrid.com/v3/mail/send", {`
- postmark — **FACT** `packages/service/comms/src/postmark/driver.ts:23` — `postJson("https://api.postmarkapp.com/email", {`
- mailgun — **FACT** `packages/service/comms/src/mailgun/driver.ts:35` — `postJson(\`${base}/v3/${options.domain}/messages\`, {`
- resend — **FACT** `packages/service/comms/src/resend/driver.ts:23` — `postJson("https://api.resend.com/emails", {`
- twilio — **FACT** `packages/service/comms/src/twilio/driver.ts:34-35` — `postJson(\`https://api.twilio.com/2010-04-01/Accounts/${options.accountSid}/Messages.json\`, {`
- vonage — **FACT** `packages/service/comms/src/vonage/driver.ts:22` — `postJson("https://rest.nexmo.com/sms/json", {`
- meta-whatsapp — **FACT** `packages/service/comms/src/meta-whatsapp/driver.ts:24-25` — `postJson(\`https://graph.facebook.com/${version}/${options.phoneNumberId}/messages\`, {`

`postJson` uses global `fetch` — **FACT** `packages/service/comms/src/drivers/fetch-json.ts:7-9`.

### Declared peers (vendor SDKs)

| peer | optional? |
| --- | --- |
| *(none)* | — |

**FACT** — `packages/service/comms/package.json` `peerDependencies` lists `@eristack/entity-id`, `drizzle-orm`, `express`, `zod` only; no SendGrid/Twilio/etc. SDK packages.

### Non-vendor subpaths and sizes

Subpaths from **FACT** `packages/service/comms/package.json` `exports` minus the seven vendor keys.

| subpath | ESM KB | CJS KB | side `.map`/`.d.ts` KB | notes |
| --- | ---: | ---: | ---: | --- |
| `.` (root) | 7.8 | 11.0 | 41.6 | +4 shared `dist/chunk-*.js` at package root |
| drizzle | 9.6 | 12.5 | 78.3 | |
| rest | 0.2 | 3.4 | 8.9 | |
| express | 1.6 | 4.8 | 13.8 | |
| nest | 0.1 | 1.1 | 0.9 | |
| testing | 3.9 | 5.2 | 15.4 | |
| zod | 0.5 | 1.7 | 3.3 | |
| **non-vendor sum** | **~23.8** | **~39.7** | | |
| **vendor sum (7 subpaths)** | **~15.5** | **~28.9** | | ESM/CJS main only |

### Rule evidence (package-level R-c, R-d)

- **R-c yes** — **FACT** shared port `CommsDriver` in `packages/service/comms/src/core/types.ts:65-77`; exported from root **FACT** `packages/service/comms/src/index.ts:18-29`.
- **R-d yes** — **FACT** `packages/service/comms/src/index.ts` has only relative `./…js` imports; no `vendor SDK` / `other external` imports.

### Violations (list; each with file:line)

*(none for R-a–R-d on comms vendor subpaths)*

---

## @eristack/payment-manager

| vendor subpath | SDK imported? (which) | plain HTTP? | root-port impl file | ESM KB | CJS KB | R-a | R-b | R-c | R-d |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- | --- |
| stripe | No (`stripe` injected by app) | No in-library HTTP | `src/stripe/driver.ts` | 3.0 | 4.4 | yes | yes | yes | yes |
| xendit | No (app-supplied `createPaymentRequest`) | No in-library HTTP | `src/xendit/driver.ts` | 2.0 | 3.1 | yes | yes | yes | yes |

**Files counted:** `dist/stripe/index.js`, `dist/stripe/index.cjs`; `dist/xendit/index.js`, `dist/xendit/index.cjs`. Side: stripe 16.2 KB; xendit 10.8 KB.

### Non-relative imports by vendor source file

| subpath | file | import | kind |
| --- | --- | --- | --- |
| stripe | `driver.ts` | `@eristack/money` | `@eristack/*` |
| stripe | `driver.ts` | `../core/errors.js`, `../core/types.js` | relative |
| stripe | `index.ts` | `./driver.js` | relative |
| xendit | `driver.ts` | `../core/types.js` (type-only) | relative |
| xendit | `index.ts` | `./driver.js` | relative |

**SDK / HTTP:**

- stripe — **FACT** no `import … from "stripe"` in `packages/service/payment-manager/src/stripe/driver.ts`; app passes SDK-shaped client — **FACT** `packages/service/payment-manager/src/stripe/driver.ts:69-72` — `export function createStripePaymentDriver(options: { stripe: StripeClient;`
- xendit — **FACT** no vendor SDK import; **FACT** `packages/service/payment-manager/src/xendit/driver.ts:27-32` documents app-supplied `createPaymentRequest` REST wrapper; driver calls `options.createPaymentRequest(...)` at **FACT** `packages/service/payment-manager/src/xendit/driver.ts:39`.

### Declared peers (vendor SDKs)

| peer | optional? |
| --- | --- |
| `stripe` | yes (**FACT** `packages/service/payment-manager/package.json` `peerDependenciesMeta.stripe.optional: true`) |
| `xendit` / Xendit SDK | not declared |

**FACT** — `peerDependencies` has `stripe`; no `xendit` (or similar) entry in `packages/service/payment-manager/package.json`.

### Non-vendor subpaths and sizes

| subpath | ESM KB | CJS KB | side KB |
| --- | ---: | ---: | ---: |
| `.` (root) | 0.7 | 10.5 | 58.4 | +7 root chunks |
| drizzle | 11.5 | 14.6 | 86.8 |
| rest | 0.2 | 8.0 | 17.8 |
| express | 0.2 | 9.9 | 18.8 |
| nest | 0.2 | 9.9 | 18.6 |
| client | 1.3 | 2.3 | 8.0 |
| react | 0.8 | 2.0 | 5.6 |
| zod | 0.6 | 2.0 | 7.4 |
| testing | 3.6 | 6.3 | 16.7 |
| backseat | 7.7 | 23.9 | 62.6 |
| **non-vendor sum** | **~27.0** | **~89.5** | |
| **vendor sum (2 subpaths)** | **~5.0** | **~7.5** | |

### Rule evidence (package-level R-c, R-d)

- **R-c yes** — **FACT** `PaymentDriver` at `packages/service/payment-manager/src/core/types.ts:67-83`; root export **FACT** `packages/service/payment-manager/src/index.ts:14-27`.
- **R-d yes** — **FACT** root `src/index.ts` only relative imports; no vendor SDK.

### Violations (list; each with file:line)

*(none for R-a–R-d on payment-manager vendor subpaths)*

**INFERENCE (§4.2a rule 2, not an R-a–R-d cell):** `stripe` peer is optional but the `stripe` subpath never imports the `stripe` package; coupling is via injected `StripeClient` (**FACT** `src/stripe/driver.ts:69-72`). `xendit` has no peer entry despite being a first-class export (**FACT** `package.json` `exports["./xendit"]`).

---

## @eristack/file-manager

| vendor subpath | SDK imported? (which) | plain HTTP? | root-port impl file | ESM KB | CJS KB | R-a | R-b | R-c | R-d |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- | --- |
| s3 | Yes — `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` | No (AWS SDK) | `src/s3/create-s3-driver.ts` | 2.7 | 3.8 | **no** | yes | yes | yes |

**Files counted:** `dist/s3/index.js`, `dist/s3/index.cjs`. Side: 11.9 KB.

### Non-relative imports by vendor source file

| subpath | file | import | kind |
| --- | --- | --- | --- |
| s3 | `create-s3-driver.ts` | `@aws-sdk/client-s3` (`DeleteObjectCommand`, `GetObjectCommand`, `HeadObjectCommand`, `PutObjectCommand`, `S3Client`, `S3ClientConfig`) | vendor SDK |
| s3 | `create-s3-driver.ts` | `@aws-sdk/s3-request-presigner` (`getSignedUrl`) | vendor SDK |
| s3 | `create-s3-driver.ts` | `../core/types.js` (type-only) | relative |
| s3 | `index.ts` | `./create-s3-driver.js` | relative |

**SDK evidence:**

- **FACT** `packages/service/file-manager/src/s3/create-s3-driver.ts:1-8` — `from "@aws-sdk/client-s3"`
- **FACT** `packages/service/file-manager/src/s3/create-s3-driver.ts:9` — `from "@aws-sdk/s3-request-presigner"`

### Declared peers (vendor SDKs)

| peer | optional? |
| --- | --- |
| `@aws-sdk/client-s3` | yes (**FACT** `peerDependenciesMeta["@aws-sdk/client-s3"].optional: true`) |
| `@aws-sdk/s3-request-presigner` | yes (**FACT** `peerDependenciesMeta["@aws-sdk/s3-request-presigner"].optional: true`) |

### Non-vendor subpaths and sizes

| subpath | ESM KB | CJS KB | side KB |
| --- | ---: | ---: | ---: |
| `.` (root) | 0.7 | 13.7 | 81.2 | +9 root chunks |
| drizzle | 6.7 | 11.3 | 57.5 |
| rest | 0.2 | 7.6 | 17.1 |
| express | 0.2 | 9.7 | 18.3 |
| nest | 0.2 | 9.6 | 18.3 |
| client | 0.2 | 3.9 | 10.8 |
| react | 5.9 | 10.4 | 32.8 |
| zod | 0.8 | 2.2 | 4.9 |
| testing | 2.3 | 5.4 | 13.1 |
| backseat | 4.3 | 44.3 | 99.6 |
| backseat/store | 1.0 | 18.2 | 37.6 |
| **non-vendor sum** | **~22.4** | **~136.2** | |
| **vendor sum (s3)** | **~2.7** | **~3.8** | |

### Rule evidence (package-level R-c, R-d)

- **R-c yes** — **FACT** `StorageDriver` at `packages/service/file-manager/src/core/types.ts:32-53`; root export **FACT** `packages/service/file-manager/src/index.ts:19-33`.
- **R-d yes** — **FACT** root `src/index.ts` only relative imports.

### Violations (list; each with file:line)

- **R-a no** — **FACT** `packages/service/file-manager/src/s3/create-s3-driver.ts:1-9` imports **two** distinct vendor SDK packages (`@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`), exceeding “at most one vendor SDK” per vendor subpath.

---

## Summary: counts of rule passes and failures across all three packages

| rule | passes | failures | notes |
| --- | ---: | ---: | --- |
| R-a (≤1 vendor SDK per vendor subpath) | 9 | 1 | failure: `file-manager` `./s3` only |
| R-b (no vendor imports another vendor subpath) | 10 | 0 | **FACT** — no `from "../sendgrid"` / `../stripe` / etc. under `packages/service/{comms,payment-manager,file-manager}/src` |
| R-c (shared driver port at package root) | 10 | 0 | `CommsDriver`, `PaymentDriver`, `StorageDriver` |
| R-d (root `.` imports no vendor SDK) | 3 packages | 0 | one check per package root entry |
| **Total (10 vendor subpaths × R-a/R-b; R-c/R-d repeated per subpath row)** | **39** | **1** | 40 scored cells in the main tables |

Vendor-built main code (ESM sum across all vendor subpaths): comms ~15.5 KB + payment-manager ~5.0 KB + file-manager ~2.7 KB ≈ **23.2 KB** vs non-vendor ESM sums ~73.2 KB (**INFERENCE** — vendor folders are small; most `dist/` bulk is adapters, drizzle, backseat, and shared chunks).

## Blockers

*(none)*