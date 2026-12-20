---
name: email-address-core
description: >
  @eristack/primitives/email-address normalizeEmail, parseEmailAddress, emailEquals, emailAddressSchema —
  lower-case local@domain normalization at the API boundary so uniqueness and contact lookups
  are plain string compares. Not SMTP (@eristack/messaging/comms) or templates (@eristack/messaging/email-template).
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/primitives/email-address"
sources:
  - packages/groups/primitives/email-address/docs/getting-started.md
---

# @eristack/primitives/email-address

Every path into an `email` column goes through one function; then a plain `UNIQUE(tenant_id, email)` index is the guarantee.

```ts
import { normalizeEmail, parseEmailAddress, emailEquals } from "@eristack/primitives/email-address";
import { emailAddressSchema } from "@eristack/primitives/email-address/zod";

normalizeEmail("  Ops@Acme.COM ");   // "ops@acme.com" | throws EmailParseError (code "EMAIL_PARSE")
parseEmailAddress(v);                 // { local, domain, address }
emailEquals(a, b);                    // false on bad input, never throws
z.object({ email: emailAddressSchema }); // transforms → handler receives canonical string
```

## Checklist

1. Request schema: `emailAddressSchema` (transforms) — do not re-normalize in the handler.
2. Drizzle: `text("email")` + unique index on `(tenant_id, email)`; never `lower(email)` functional indexes.
3. Pre-insert duplicate check → 409; keep the index as the real guard.
4. Compose with `@eristack/primitives/phone` / `@eristack/primitives/contact` / `@eristack/primitives/person` at the handler — primitives do not import each other.
5. Login identifiers for `@eristack/access/jwt-auth`: normalize before `registerCredentials` and `login`.

## Do not

- Send mail here (`@eristack/messaging/comms`) or render templates (`@eristack/messaging/email-template`).
- Expect RFC 5322 quoted locals, IDN/punycode, or deliverability checks.
- Store un-normalized input anywhere that participates in equality.



