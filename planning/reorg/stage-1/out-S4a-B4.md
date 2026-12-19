# out-S4a-B4

FACT: Annotated 23 A-class names in packages/infrastructure/backseat/src/{core/types,errors,json-error,filter}.ts and ports/document-store.ts with the order's @deprecated text.
FACT: The W13 table lists only 23 rows classed `A`, although its summary says 24. All 23 table rows were annotated; no row was skipped.
FACT: Added a "Deprecations" section to docs/index.md and `.changeset/backseat-deprecate-store-names.md`.
FACT: Five existing one-line JSDoc comments were expanded to multi-line to hold the tag (comment lines only; text preserved).
FACT: Build/typecheck/test not run (only comments changed).

## Blockers
None (24 vs 23 count discrepancy noted above).
