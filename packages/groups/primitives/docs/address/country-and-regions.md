---
title: Country & regions
---

# Country & regions

## ISO 3166-1 alpha-2 country codes

`countryCode` must be **exactly two letters** (ASCII). `normalizeCountryCode`:

- Trims whitespace
- Uppercases (`id` → `ID`)
- Throws `AddressParseError` if not `/^[A-Z]{2}$/` after normalize

```ts
import { normalizeCountryCode } from "@eristack/primitives/address";

normalizeCountryCode("  de "); // "DE"
normalizeCountryCode("USA");   // throws — use "US"
normalizeCountryCode("123");   // throws
```

Store **codes** in Drizzle, not display names. Country labels belong in app i18n (`ID` → "Indonesia" / "Indonesien").

## isSameCountry

Compare two addresses (or partial inputs) without full normalize:

```ts
import { isSameCountry } from "@eristack/primitives/address";

isSameCountry(
  { line1: "A", locality: "X", countryCode: "us" },
  { line1: "B", locality: "Y", countryCode: "US" },
); // true
```

Use for:

- Domestic vs export tax rules
- Freight zone selection
- Filtering partners by market

**Edge case:** `isSameCountry` normalizes codes before compare — `"gb"` and `"GB"` match. Invalid codes still throw when either address is fully normalized via `normalizeAddress`.

## Production path (assigned countries)

`normalizeCountryCode` accepts any two letters. When the country must be an assigned ISO code, validate with `@eristack/iso-3166` first. Full sample: iso-3166 getting started §4.

```ts
import { normalizeAddress } from "@eristack/primitives/address";
import { normalizeAlpha2, normalizeSubdivisionCode } from "@eristack/iso-3166";

const countryCode = normalizeAlpha2(input.countryCode);
const region = input.region
  ? normalizeSubdivisionCode(countryCode, input.region)
  : undefined;
const addr = normalizeAddress({ ...input, countryCode, region });
```

`normalizeSubdivisionCode` checks format and the country prefix. It does not prove the subdivision is in the official list.

## Region (subdivision) field

`region` is optional `RegionCode` — conventionally **ISO 3166-2** (`US-CA`, `GB-ENG`, `ID-JK`).

The library:

- Trims and drops empty region on normalize
- Does **not** validate that region belongs to country
- Does **not** expand region to full state name

App responsibilities:

- Validate region against a lookup table when required (e.g. US/CA sales tax)
- Leave `region` undefined for countries where subdivision is not collected
- Keep region as string in forms/API — no enum in core (apps vary by rollout)

## postalCode

Optional string — formats differ globally (`90210`, `SW1A 1AA`, `10110`). `@eristack/primitives/address` trims only. Add per-country validators in app services if needed.

## Formatting and country placement

`formatAddressLines` always puts **country code on its own last line** — common on international invoices:

```text
Jl. Sudirman 1
Jakarta ID-JK 10110
ID
```

`formatAddressOneLine` appends country last with default `", "` separator:

```text
Jl. Sudirman 1, Jakarta, ID-JK, 10110, ID
```

Override separator for localized single-line labels:

```ts
formatAddressOneLine(address, { separator: " · " });
```

## Multi-address partners

ERP partners often have bill-to, ship-to, and remit-to. Each row is a `PostalAddress` — same normalize/format pipeline. `isSameCountry` helps when bill-to country drives tax but ship-to drives freight.

## Indonesia admin division codes

For **province → regency/city → district → village** numeric codes (and app-owned hamlet / community block / neighborhood), use `@eristack/id-wilayah` — not the `region` field alone. Keep `countryCode` as `ID` via `@eristack/iso-3166`; store admin codes on app-owned columns validated with `normalizeAdminDivisionCode`. See `@eristack/id-wilayah` getting started.

## What we deliberately omit

- CLDR or UN country name lists
- Geocoding / lat-long
- Automatic reordering of lines for JP vs US locale beyond the fixed line builder

Those stay in app or future adapter packages so core stays cheap to integrate.

