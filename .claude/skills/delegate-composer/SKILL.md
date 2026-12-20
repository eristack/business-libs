---
name: delegate-composer
description: Delegate well-specified, token-heavy coding (boilerplate, repeated edits across files, adapters copied from an existing one, tests from a case list, docs/skill updates) to Cursor's Composer through the cursor-agent CLI, while Claude keeps design, specs and review. Use when the user asks to delegate to Cursor/Composer, or when an implementation task is large, mechanical and checkable by a command.
---

# Delegate to Composer

Claude decides and verifies; Composer types. The saving comes from Claude not generating the code and not reading it all back.

## Delegate or keep

Delegate when all three hold: the design is settled, a pattern or exact requirement exists, and a command can prove the result.

Keep: architecture and public API choices, money/ledger/auth **logic**, unclear failures, and edits smaller than the spec they would need.

## Steps

1. **Investigate just enough to write the spec.** Probe risky assumptions yourself; a wrong spec costs more than the probe.
2. **Isolate.** Composer runs with `--force` (no command prompts), so never point it at the main checkout:
   ```bash
   W=$HOME/.cursor/worktrees/business-libs/<task>
   git worktree add --detach "$W" HEAD
   cd "$W" && pnpm install --frozen-lockfile && pnpm turbo run build --filter=<pkg>...
   ```
   The worktree starts from the last commit. If the task depends on uncommitted changes, stop and ask the user to commit first. Do dependency changes yourself, before handing over.
3. **Write the spec** to a scratchpad file (template below).
4. **Run** in the background:
   ```bash
   cd "$W" && cursor-agent -p --trust --force --model composer-2.5 --output-format json "$(cat spec.md)" > out.json
   ```
   The JSON holds `result` (the summary), `session_id` and `usage`.
5. **Verify; do not trust the summary.** Check `git status --short` and `git diff --stat` for out-of-scope files, rerun the acceptance command yourself, read source changes in full, and sample tests and boilerplate. For a bug fix, revert the fix and confirm the test fails.
6. **Correct** by resuming, with only the delta: `cursor-agent -p --trust --force --resume <session_id> --output-format json "<correction>"`. After two failed corrections, finish it yourself.
7. **Report** what Composer did, what you verified, and where the worktree is. Commits follow `CONTRIBUTING.md`. Ask before bringing changes into the main checkout or removing a worktree.

## Spec template

```markdown
# Task: <one line>
## Why            <only what affects decisions>
## Edit           <exact files; "only these">
## Pattern        <path to copy>
## Requirements   <checkable; include known traps>
## Rules          No git writes, installs, network, or other files. If the spec contradicts the source, stop and report.
## Accept         <commands; fix until green>
## Reply          Max 12 lines: files, pass/fail counts, deviations. No code, no logs.
```

Point to files by path instead of pasting them. Never put secrets in a spec: it is sent to Cursor.

## Repo traps to put in specs when relevant

- Tests import `../src/...`, never `dist` or `@eristack/*` subpaths.
- Vitest emits decorator metadata and tsup does not: Nest constructor params need an explicit `@Inject(...)`, and source tests will not catch a missing one unless they check `self:paramtypes`.
- Money and decimals are strings. Changesets are `patch`, one package per file.
- `pnpm sync` and `pnpm check` are Claude's job after review, not Composer's.
