---
title: Explain
description: Run eristack explain on a standard, decision, option, layer, or error code. Unknown ids return EXPLAIN_UNKNOWN with close matches.
---

# Explain

`eristack explain <id> [--json]` prints the rule, why it exists, packages, and `intent load` skill ids from `erp-standards.yaml`, `decisions.yaml`, composer layers, and CLI error codes.

`--json` prints JSON only on stdout. Human output is plain text on stdout.

```bash
node packages/infrastructure/cli/dist/cli.js explain multi-currency --json
node packages/infrastructure/cli/dist/cli.js explain CONSTRAINT_VIOLATED
node packages/infrastructure/cli/dist/cli.js explain http:express --json
```

`multi-currency` resolves to the standard `multi-currency-money`. Decision options can be named `question:value` when the value is ambiguous (`none`, `vercel`).

## Payload

| Field | Meaning |
| --- | --- |
| `id` | Canonical id |
| `kind` | `standard`, `decision`, `option`, `layer`, `error`, or `ids` |
| `title` | Short name |
| `rule` | The rule or option effect |
| `why` | Doctor check text, layer reason, or error rationale |
| `packages` | `@eristack/*` packages when the id is a standard |
| `skills` | Intent skill ids |
| `intent` | `pnpm exec intent load …` lines |

Unknown ids return `EXPLAIN_UNKNOWN`. The reason lists close matches.

`ADD_NOT_ADDITIVE` and `ADD_CONFLICT` are explained as error codes. See [Add](./add.md).
