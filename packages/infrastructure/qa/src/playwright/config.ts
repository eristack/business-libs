/**
 * Verified against Playwright 1.66.1 (`playwright/types/test.d.ts` + `lib/common/retries.ts`):
 * - Conditional retries are `retries: Array<{ count, condition?: RegExp }>`. After each failed
 *   attempt, Playwright keeps entries whose `condition` matches any `error.message` (or that
 *   have no condition), then uses the **largest matching `count`**. The latest failed attempt
 *   decides; a later non-matching error drops back to the unconditional count.
 * - `count` is retry attempts, not total runs (`willRetry`: `results.length <= retries`).
 * - Deferred queueing is the top-level option **`retryStrategy: "deferred"`** (also
 *   `"immediate"` | `"isolated"`). Plan name matches the 1.66 API.
 * - `{ count: 0 }` is valid and is how non-infra failures stay unretried while infra errors
 *   still match the second entry.
 */
import {
  defineConfig,
  devices,
  type PlaywrightTestConfig,
} from "@playwright/test";
import type { GuardOptions } from "./guard.js";

export const INFRA_ERRORS =
  /Target crashed|worker process exited unexpectedly|net::ERR_|ECONNRESET|socket hang up/;

export type QaConfigOptions = {
  devUrl: string;
  devServer?: string;
  allow?: RegExp[];
};

export type QaPlaywrightConfig = PlaywrightTestConfig<{ guard: GuardOptions }>;

function envValue(name: string): string | undefined {
  const value = process.env[name];
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function defineQaConfig(
  options: QaConfigOptions,
  overrides?: QaPlaywrightConfig,
): QaPlaywrightConfig {
  const ci = !!process.env.CI;
  const qaBaseUrl = envValue("QA_BASE_URL");
  const qaUser = envValue("QA_USER");
  const baseURL = qaBaseUrl ?? options.devUrl;

  const config: QaPlaywrightConfig = {
    testDir: "qa",
    fullyParallel: true,
    forbidOnly: ci,
    retries: ci
      ? [{ count: 0 }, { count: 2, condition: INFRA_ERRORS }]
      : 0,
    retryStrategy: "deferred",
    reporter: ci
      ? [
          ["failures"],
          ["html", { open: "never", onlyFailures: true }],
        ]
      : [
          ["list"],
          ["html", { open: "never" }],
        ],
    use: {
      baseURL,
      locateOnlyVisible: true,
      reducedMotion: "reduce",
      trace: "retain-on-failure",
      screenshot: "only-on-failure",
      video: "retain-on-failure",
      guard: { allow: options.allow ?? [], enabled: true },
    },
  };

  if (!qaBaseUrl && options.devServer) {
    config.webServer = {
      command: options.devServer,
      url: options.devUrl,
      reuseExistingServer: !ci,
    };
  }

  if (qaUser) {
    config.projects = [
      { name: "setup", testMatch: /.*\.setup\.ts/ },
      {
        name: "chromium",
        testIgnore: /.*\.setup\.ts/,
        dependencies: ["setup"],
        use: {
          ...devices["Desktop Chrome"],
          storageState: "qa/.auth/user.json",
        },
      },
    ];
  } else {
    config.testIgnore = /.*\.setup\.ts/;
  }

  return defineConfig({ ...config, ...overrides });
}
