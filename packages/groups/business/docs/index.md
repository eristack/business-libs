---
title: "@eristack/business"
description: Group package for QUPS, tax, doc numbers, ledgers, valuations, and ERP route tables — consume by subpath only.
---

# @eristack/business

Ten members, one install. Import by subpath; there is no root export.

| Subpath | Purpose |
| --- | --- |
| `./qups` | Line pricing calculator (2-of-3 QUPS) |
| `./tax` | Effective-dated tax rate registry |
| `./rounding-policy` | Named rounding rules per currency |
| `./doc-number` | Format, parse, sequence document numbers |
| `./doc-transitions` | PBAC transition presets |
| `./hash-chained-ledger` | Append-only hash-chained ledger primitive |
| `./financial-ledger` | Money ledger on hash-chained store |
| `./stock-movement` | Quantity ledger |
| `./valuations` | FIFO/LIFO/FEFO and layered valuation |
| `./opinion` | ERP REST route table over PBAC + data-grid |

Temporary `./doc-number/backseat`, `./qups/backseat`, and `./hash-chained-ledger/backseat` (+ `/store`) exports move to `@eristack/backseat/modules/*` in Stage 4b.

## Member docs

- [QUPS](./qups/index.md) · [Tax](./tax/index.md) · [Rounding policy](./rounding-policy/index.md)
- [Doc number](./doc-number/index.md) · [Doc transitions](./doc-transitions/index.md)
- [Hash-chained ledger](./hash-chained-ledger/index.md) · [Financial ledger](./financial-ledger/index.md)
- [Stock movement](./stock-movement/index.md) · [Valuations](./valuations/index.md) · [Opinion](./opinion/index.md)