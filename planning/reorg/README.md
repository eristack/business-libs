# Reorg program

Decision-first reorganization of how `@eristack/*` is packaged and released. **Planning only until the owner approves Stage 2.**

| File | Holds |
| --- | --- |
| [`directive.md`](./directive.md) | **The live plan.** Facts, decisions A/B/C, deferred items and their triggers, stage sequence, open questions. |
| [`source-brainstorm.md`](./source-brainstorm.md) | Original ChatGPT brainstorm. Idea source only; superseded by `directive.md`. Do not load it into agent context unless asked. |
| [`stage-0/`](./stage-0/) | Work orders (`W*.md`) and their outputs. |

## Roles

- **Planner (architect):** writes work orders, reviews every output against them, owns `directive.md` and `stage-0/report.md`.
- **Workers (cheaper agents):** execute exactly one work order each. No design decisions.
- **Owner:** decides at the gates (end of Stage 2, end of Stage 4).

## Rules for everyone

1. Stage 0 is **read-only** with respect to `packages/`, `apps/`, `tooling/`, `.github/`, root configs. Workers write only to their one named output file under `planning/reorg/stage-0/`.
2. Never run `pnpm install`, `git commit`, `git push`, `npm publish`, or anything that mutates `node_modules` or the lockfile.
3. Every claim in an output is labelled `FACT` (with the command or file path that proves it) or `INFERENCE`. Unlabelled claims are rejected.
4. If an order is ambiguous or a command fails, **stop and write the problem in the output file under `## Blockers`**. Do not improvise a different method.
5. Do not read `packages/ai/ai-knowledge/src/generated/*` or `archive/`.

## Status

| Stage | State |
| --- | --- |
| 0 Recon | **Done** except W5 (blocked on consumer paths). See [`stage-0/report.md`](./stage-0/report.md). |
| 1–6 | Not started |
