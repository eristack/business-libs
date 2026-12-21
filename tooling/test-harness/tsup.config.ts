import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: false,
  sourcemap: true,
  clean: true,
  target: "node20",
  // Native/driver modules must resolve from node_modules at runtime (bundling breaks binding lookup).
  external: ["better-sqlite3", "pg", "drizzle-orm", /^drizzle-orm\//, "prisma", /^prisma\//, /^@prisma\//],
});
