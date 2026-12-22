# QA

Playwright preset from `@eristack/qa`. Specs live in this directory.

## Env

- `QA_BASE_URL` — deployed app. Unset or empty uses the local preview/dev URL (`http://127.0.0.1:4173`).
- `QA_USER` — login user for `loginSetup`. Unset skips the setup project.
- `QA_PASSWORD` — login password for `loginSetup`.

Do not commit `qa/.auth/`.

## Run

```bash
pnpm exec playwright install chromium
QA_USER=smoke QA_PASSWORD=smoke-password pnpm qa
```
