---
"@eristack/percent": patch
---

Reject non-finite and non-decimal percent strings (`NaN%`, `Infinity`, hex literals) with `PercentParseError`; object-path parsers (`fromBasisPoints`, `PercentInput`) no longer surface raw `DecimalError`.