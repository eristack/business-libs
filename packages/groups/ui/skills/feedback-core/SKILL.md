---
name: feedback-core
description: >
  @eristack/ui/feedback createBusy().run(work, label) nested counter; runFeedbackSequence confirm→busy→callbacks;
  createProgressObserver for fetch/mutate/navigate signals. React BusyProvider/useBusyState. App owns lock UI and toasts.
  Pair with @eristack/runtime/store/express createErrorCatalog for B2 disposition. Use for ERP shell busy lock (3ss B1/B5).
metadata:
  type: core
  library: "@eristack/ui/feedback"
sources:
  - packages/ui/feedback/docs/getting-started.md
---

# @eristack/ui/feedback

```ts
import { createBusy, runFeedbackSequence } from "@eristack/ui/feedback";
import { BusyProvider, useBusyState } from "@eristack/ui/feedback/react";

const busy = createBusy();
await busy.run(() => api.save(), "Saving");

await runFeedbackSequence({
  busy,
  confirm: () => confirm("Delete?"),
  label: "Deleting",
  work: () => api.delete(),
  onSuccess: () => toast.success("Done"),
  onError: (err) => toast.error(String(err)),
});
```

Errors: `createErrorCatalog` from `@eristack/runtime/store/express` — `#http-errors`.


