---
"@eristack/ai-knowledge": patch
---

Guides and skills use the new monorepo commands (`pnpm check`, `pnpm sync`) and drop the retired `@eristack/ai-dev` and `@eristack/ai-workflow` from recipes and the toolbox decision tree.

The `dev-conventions` guide and skill now cover app (consumer) conventions only — design targets, adapter subpaths, testing, upgrades, upstream tickets; monorepo contributor rules moved to the business-libs `CONTRIBUTING.md`.
