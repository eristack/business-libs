# @eristack/qa

## 0.1.0

### Minor Changes

- d587530: New package `@eristack/qa/playwright`: a Playwright preset for web-app QA. `defineQaConfig` (infra-only CI retries, deferred retry strategy, optional dev server and login projects), an auto `guard` fixture that fails tests on console errors, page errors and 5xx, `loginSetup`, `uniqueName`, a non-clicking `crawl`, and `expectSkeleton` aria baselines. Peer: `@playwright/test >=1.66 <2`.
