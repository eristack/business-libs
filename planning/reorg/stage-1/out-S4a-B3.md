# S4a B3 output

| Package | Status |
| --- | --- |
| jwt-auth | done (build ok, tests 38 pass; typecheck fails only on `@eristack/data-grid` missing d.ts in dist, mid-rebuild by a parallel worker, unrelated) |
| payment-manager | done (build, typecheck, tests pass) |
| pbac | done (build, typecheck, tests pass) |
| rbac | done (build, typecheck, tests pass) |

Annotated every exported function/const of each `/backseat` and `/backseat/store` entry at its definition site. Type-only exports skipped. No entry exceeds 15 symbols.
Banners inserted directly after the doc frontmatter (frontmatter must stay first). payment-manager skill: `// (deprecated, see docs)` appended after the import line (comment placement keeps the snippet valid).
Non-comment added lines: 0 (the skill import line is re-emitted with a trailing comment only).

## Blockers
- Plain `pnpm --filter P build typecheck test` is parsed as one script; ran each separately.
- jwt-auth typecheck: see above.
