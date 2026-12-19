# @eristack/fraction

> **Deprecated.** This package has moved to `@eristack/primitives/fraction`. This is the last release of `@eristack/fraction`. See the old-to-new import table in `@eristack/ai-knowledge#upgrading-eristack`.

Exact **rational** numbers as reduced fractions (`num` / `den` strings). BigInt normalization — no float literals.

- Parse `3/4`, mixed `1 1/2`, integers
- Exact `+ − × ÷` and compare
- `approximateFraction` / `convergentFraction` for decimals and irrationals (bounded denominator)

```bash
pnpm add @eristack/fraction
```

Docs: [getting started](./docs/getting-started.md) · Intent: `@eristack/fraction#fraction-core`
