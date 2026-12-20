# @eristack/business

## 0.1.1

### Patch Changes

- 027e9d5: Remove temporary qups and hash-chained-ledger `backseat` subpath exports (adapters on `@eristack/backseat/modules/*`).
- 8c7a726: Remove the temporary `doc-number/backseat` subpaths and the `@eristack/backseat` peer.
- a953d8f: Export `normalizeScope` from `@eristack/business/doc-number` so the backseat adapter can use the public subpath.
- 21f4aa1: Initial group package consolidating qups, tax, rounding-policy, doc-number, doc-transitions, hash-chained-ledger, financial-ledger, stock-movement, valuations, and opinion.

Initial group package consolidating former `@eristack/qups`, `@eristack/doc-number`, and related capability/service packages.
