---
name: address-core
description: >
  @eristack/primitives/address normalized PostalAddress — trim, format, any two-letter country.
  Assigned countries: normalizeAlpha2 from @eristack/iso-3166 before normalizeAddress.
  App owns partner tables; no geocoding.
metadata:
  author: eristack
  version: "0.1"
sources:
  - packages/groups/primitives/address/docs/index.md
---

# @eristack/primitives/address

String-first **postal addresses** — trim on normalize, **ISO 3166-1 alpha-2** country codes uppercased.

```ts
import { normalizeAddress, formatAddressOneLine } from "@eristack/primitives/address";

const addr = normalizeAddress({ line1: "Jl. Sudirman 1", locality: "Jakarta", countryCode: "id" });
formatAddressOneLine(addr); // "Jl. Sudirman 1, Jakarta, ID"
```

## Checklist

1. `normalizeAddress` on every write to Drizzle — canonical uppercase country + trimmed fields.
2. `postalAddressSchema` from `@eristack/primitives/address/zod` on APIs — normalize after parse.
3. `formatAddressLines` for invoice PDFs; `formatAddressOneLine` for shipping labels.
4. Tax/freight: `isSameCountry(billTo, shipTo)` — app owns rate tables.
5. Two letters is shape only. Assigned countries: `normalizeAlpha2` from `@eristack/iso-3166`, then `normalizeAddress`.
6. Optional `region`: `normalizeSubdivisionCode(countryCode, region)` (format + country prefix, not a full subdivision list).
7. Indonesia numeric admin codes: `@eristack/id-wilayah`, not `region` alone.

## Exports

`normalizeAddress`, `normalizeCountryCode`, `formatAddressOneLine`, `formatAddressLines`, `isSameCountry`, `AddressParseError`, `PostalAddress` type, `./zod` `postalAddressSchema`.

## Do not

- Store display country names in place of codes
- Pass `"USA"` — alpha-2 only (`US`)
- Expect geocoding or postal authority validation in core
- Reinvent trim/uppercase — use exported normalize helpers

