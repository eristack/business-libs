---
name: comms-adapters
description: >
  @eristack/messaging/comms/express createCommsRouter — POST /send, GET /messages/:id,
  POST /webhooks/:vendor; Twilio x-twilio-webhook-url header.
metadata:
  type: adapters
  library: "@eristack/messaging/comms"
sources:
  - "eristack/business-libs:packages/groups/messaging/docs/comms/webhooks.md"
---

# Comms adapters

```ts
import express from "express";
import { createCommsRouter } from "@eristack/messaging/comms/express";

app.use(express.json());
app.use(
  "/comms/webhooks/twilio",
  express.urlencoded({ extended: false }),
  (req, _res, next) => {
    req.headers["x-twilio-webhook-url"] = process.env.TWILIO_WEBHOOK_PUBLIC_URL!;
    next();
  },
);
app.use("/comms", createCommsRouter({ hub }));
```

Require jwt-auth (or internal service auth) on `/comms/send` only.

