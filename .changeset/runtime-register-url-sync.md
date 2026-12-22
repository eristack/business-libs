---
"@eristack/runtime": patch
---

data-grid/react: add register URL sync hooks (`useRouteSearchGridBoot`, `useSyncGridQueryToUrl`, `useRegisterDataGridSync`, `useLocalRegisterDataGridSync`) that take a `{ search, navigate }` router adapter, so a committed grid query survives multitab restores while an empty URL stays empty.
