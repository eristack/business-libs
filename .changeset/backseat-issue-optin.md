---
"@eristack/backseat": patch
---

`registerJwtAuthBackseat` no longer registers `jwt-auth.issue` unless `enableIssue: true`. That route signs tokens for any subject. Enabling it requires `authorizeIssue`; a false hook returns 403. `paths.issue` still renames the route when it is enabled.
