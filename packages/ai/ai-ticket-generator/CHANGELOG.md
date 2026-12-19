# @eristack/ai-ticket-generator

## 0.1.3

### Patch Changes

- 789dbe0: GitHub issue drafts (`*.github-issue.md` + manifest + `gh issue create` command) are the primary deliverable; maintainer intake docs point at GitHub issues instead of copying into `planning/items/`.

  Feasibility hints point adapter work at `@eristack/ai-knowledge#app-wiring` instead of the removed `examples/*`.

## 0.1.2

### Patch Changes

- b793eed: Add suggestPackageFromStackTrace and expand getting-started feasibility examples.

## 0.1.1

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.

## 0.1.0

### Minor Changes

- 09e43e0: Add `@eristack/ai-ticket-generator`: portable bug/suggestion tickets, feasibility gate, mandatory `ticket.yaml` subscription (`pnpm ticket:check`), and `eristack-ticket` CLI for maintainer handoff files.
