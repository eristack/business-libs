# @eristack/entity-id

> **Deprecated.** This package has moved to `@eristack/primitives/entity-id`. This is the last release of `@eristack/entity-id`. See the old-to-new import table in `@eristack/ai-knowledge#upgrading-eristack`.

UUID **v7** primary keys for ERP tables — time-sortable, strict parse, optional Drizzle default.

```ts
import { generateEntityId, parseEntityId } from "@eristack/entity-id";

const id = generateEntityId();
parseEntityId(id);
```

Docs: [getting started](./docs/getting-started.md).
