/**
 * Shared tsup options. Callers import `defineConfig` from `tsup` in the package
 * so tsup resolves from that package. `entry` stays per package. Extra keys
 * (`banner`, `platform`, `shims`, …) pass through `rest`.
 */
export function eristackTsupOptions(options) {
  const { entry, external, ...rest } = options;
  return {
    entry,
    format: ["esm", "cjs"],
    dts: false,
    sourcemap: true,
    clean: true,
    ...(external ? { external } : {}),
    ...rest,
  };
}
