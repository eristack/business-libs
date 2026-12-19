# W10: jwt-auth coupling to data-grid, and the zod peer
**Read first:** [`../README.md`](../README.md) and [`../directive.md`](../directive.md). Read-only on everything except your one output file. No installs, builds that write outside `dist/`, commits, or pushes. Label claims FACT or INFERENCE. Problems go under `## Blockers`. Do not read `archive/` or `packages/ai/ai-knowledge/src/generated/*`.
**Output:** `stage-0/out-W10-jwt-auth.md`

## Questions
1. List every file in `packages/service/jwt-auth/src` that imports `@eristack/data-grid`, and which `exports` subpath each file is reachable from. Which names does it import?
2. Can the data-grid import be confined to ONE subpath (e.g. a `./session-grid` subpath) so the package root, `./rest`, `./client`, `./react` do not need it? State the minimal change (files and lines), as INFERENCE.
3. Where is `zod` imported in jwt-auth src, and from which subpaths? Is it needed by the core at runtime? Compare with 3 sibling packages' peer declaration of `zod`.
4. List jwt-auth's peerDependencies with optional flags (FACT, from package.json).

## Acceptance
Every claim cites file path (and line where useful). Ends with a recommendation: (a) keep coupling, (b) confine to subpath, with an effort estimate S/M/L.
