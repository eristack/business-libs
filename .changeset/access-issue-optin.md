---
"@eristack/access": patch
---

`POST /auth/issue` is off by default. The route signs access and refresh tokens for any `subject`, so leaving it mounted without a guard lets any caller take over any account. Enable it only with `enableIssue: true` and `authorizeIssue`; missing the hook throws `JWT_AUTH_ISSUE_UNAUTHORIZED_CONFIG` at construction, and a false hook returns 403. Caller-supplied issue `claims` are dropped unless listed in `allowedIssueClaims` (default `[]`). `createJwtAuth` now requires `accessSecret` of at least 32 characters unless `allowWeakSecret: true`.
