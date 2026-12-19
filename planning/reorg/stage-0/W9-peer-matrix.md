# W9 — Peer matrix per proposed group

**Read first:** [`../README.md`](../README.md) rules. **Input:** `planning/reorg/stage-0/out-W1-inventory.md`. **Output:** `planning/reorg/stage-0/out-W9-peer-matrix.md`.

## Goal

For each proposed consolidated package (below), compute the union of external peers and spot subpaths that would break the proposed rules. Use W1's table plus each package's `package.json` for details. No builds.

## Groups (fixed for this order; copy exactly)

| group | member packages (names without `@eristack/`) |
| --- | --- |
| primitives | money percent fraction timestamp uom dimension geo address phone email-address person contact checksum entity-id currency-pair business-calendar fiscal-calendar payment-instrument |
| business | qups tax rounding-policy doc-number doc-transitions financial-ledger stock-movement valuations hash-chained-ledger |
| access | rbac abac pbac jwt-auth oauth api-key |
| runtime | rest opinion health logger vercel-adapters rate-limit idempotency outbox epoch data-grid |
| comms | comms email-template |
| payments | payment-manager |
| files | file-manager pdf-render spreadsheet-render |
| ui | design-system form-ui line-grid list-shell filter-builder doc-shell master-detail multitab command-palette policy-ui spreadsheet-operator feedback |
| drizzle | drizzle drizzle-kit-helpers |
| registries | iso-3166 unlocode id-wilayah (reported per dataset, not unioned) |
| standalone | backseat ai-knowledge ai-ticket-generator local-monorepo-versioning |

## Steps

1. Per group: table of `external peer -> member packages that declare it -> optional in all? (yes/no)`. External = anything not starting with `@eristack/`.
2. Per group: the union count of external peers, and total subpaths and dist KB (sum from W1).
3. **Intra-group `@eristack/*` peers** (become same-package, so they disappear): list them. **Cross-group `@eristack/*` peers**: list `from-group -> to-group (member pairs)`. State whether the cross-group graph has a cycle, using only this data, and show the path if so.
4. **Rule checks** (yes/no with the package.json path as evidence):
   - P-a: in `primitives`, `business`, `access`, `runtime`, a package that peers on `react` also exposes it only under a subpath (`./react`, `./react/*`), not in `.`.
   - P-b: `ui` members all peer on `react` non-optionally.
   - P-c: any member package that has a **non-optional** peer on a server library (`express`, `@nestjs/*`, `drizzle-orm`, `pg`) while sitting in a group that also contains browser-only subpaths.
   - P-d: `zod` is optional in every member (flag exceptions; `jwt-auth` is known to differ).
5. Flag any package whose group placement forces a peer onto groups that otherwise do not need it.

## Output format

```
## <group> (n packages, m subpaths, X KB dist, k external peers)
### External peers table
### Intra-group @eristack peers (disappear)
### Cross-group @eristack peers
## Cross-group graph and cycles
## Rule checks (P-a..P-d)
## Placement flags
## Blockers
```

## Acceptance

Group member counts match the table above (sum 70 except registries counted as 3 and standalone as 4: total must equal 70). Every yes/no cites a path. Nothing edited. Paste `git status --short`.

## Do not

Do not move packages between groups or propose new groups. Report only.
