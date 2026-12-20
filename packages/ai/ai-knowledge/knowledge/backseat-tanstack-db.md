# Backseat commits to TanStack DB

`@eristack/backseat/db` is the canonical client data layer for in-browser prototypes: collections sync from `handlers.list()`, mutations call `handlers.create|patch|delete`, and `backseat.subscribe()` keeps collections aligned with devtools, HTTP, actions, and `store.atomic`.

Graduation swaps `backseatCollectionOptions` for production collection options (`queryCollectionOptions`, Electric, etc.) while keeping collection names and live queries unchanged.

Load `@eristack/backseat#backseat-db` for wiring snippets.