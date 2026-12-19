# W8 — Vendor-subpath audit of `comms`, `payment-manager`, `file-manager`

**Read first:** [`../README.md`](../README.md) rules. **Output:** `planning/reorg/stage-0/out-W8-vendor-audit.md`.

## Goal

Test the vendor rules in `directive.md` §4.2a against the three heaviest vendor-bearing packages, **using existing source and existing `dist/` only**. No building, no installing.

## Steps (repeat for `packages/service/comms`, `packages/service/payment-manager`, `packages/service/file-manager`)

1. List every vendor subpath (comms: sendgrid, postmark, mailgun, resend, twilio, vonage, meta-whatsapp; payment-manager: stripe, xendit; file-manager: s3).
2. For each vendor subpath, from its source file list every non-relative import. Mark each as: `vendor SDK`, `node builtin`, `@eristack/*`, or `other external`.
3. Answer per vendor subpath: **does it import a vendor SDK package at all, or does it call the vendor over plain `fetch`/HTTP?** Quote the import line or the fetch call with file and line.
4. Check `peerDependencies` and `peerDependenciesMeta` in `package.json`: which vendor SDKs are declared and are they optional?
5. Rule checks, each a yes/no with evidence:
   - R-a: each vendor subpath imports at most **one** vendor SDK.
   - R-b: no vendor subpath imports another vendor subpath.
   - R-c: a shared driver port/interface exists in the package root (name it and the file).
   - R-d: package root (`.`) imports no vendor SDK.
6. Size: for each vendor subpath, `du -sk` of its built files under `dist/` (list the files counted; sum ESM and CJS separately; do not include `.map`/`.d.ts` in the main figure but report their total on the side). If `dist/` is missing, write `n/a`.
7. List the **other** (non-vendor) subpaths of each package with their sizes, so the vendor share of the package is visible.

## Output format

```
## <package>
| vendor subpath | SDK imported? (which) | plain HTTP? | root-port impl file | ESM KB | CJS KB | R-a | R-b | R-c | R-d |
### Declared peers (table with optional flag)
### Non-vendor subpaths and sizes
### Violations (list; each with file:line)
## Summary: counts of rule passes and failures across all three packages
## Blockers
```

## Acceptance

Every yes/no has file:line evidence. Nothing edited or built. Paste `git status --short`.
