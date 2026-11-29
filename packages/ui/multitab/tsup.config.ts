import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/react/index.ts", "src/react/tanstack.tsx"],
    external: ["react", "@tanstack/react-router"],
  }),
);
