/**
 * Shared Vitest `test` options for @eristack packages.
 * Callers import `defineConfig` from `vitest/config` in the package (so Vite
 * resolves vitest from that package). Omit `include` to keep Vitest's default
 * discovery, which is what picks up `*.test.tsx`.
 */
export function eristackTest(overrides = {}) {
  return {
    environment: "node",
    // Prisma-backed suites run `prisma generate` once per file; give them headroom when turbo runs packages in parallel.
    testTimeout: 60_000,
    hookTimeout: 120_000,
    ...overrides,
  };
}
