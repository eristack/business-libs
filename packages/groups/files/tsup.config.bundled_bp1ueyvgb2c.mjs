// tsup.config.ts
import { defineConfig } from "tsup";

// ../../../tooling/config/tsup.mjs
function eristackTsupOptions(options) {
  const { entry, external, ...rest } = options;
  return {
    entry,
    format: ["esm", "cjs"],
    dts: false,
    sourcemap: true,
    clean: true,
    ...external ? { external } : {},
    ...rest
  };
}

// tsup.config.ts
var tsup_config_default = defineConfig(
  eristackTsupOptions({
    entry: {
      "file-manager/index": "src/file-manager/index.ts",
      "file-manager/s3/index": "src/file-manager/s3/index.ts",
      "file-manager/testing/index": "src/file-manager/testing/index.ts",
      "file-manager/drizzle/index": "src/file-manager/drizzle/index.ts",
      "file-manager/rest/index": "src/file-manager/rest/index.ts",
      "file-manager/express/index": "src/file-manager/express/index.ts",
      "file-manager/nest/index": "src/file-manager/nest/index.ts",
      "file-manager/client/index": "src/file-manager/client/index.ts",
      "file-manager/react/index": "src/file-manager/react/index.ts",
      "file-manager/zod/index": "src/file-manager/zod/index.ts",
      "pdf-render/index": "src/pdf-render/index.ts",
      "spreadsheet-render/index": "src/spreadsheet-render/index.ts"
    },
    external: [
      "@eristack/primitives/entity-id",
      "@eristack/primitives/entity-id/drizzle",
      "@eristack/runtime/store/adapters",
      "@aws-sdk/client-s3",
      "@aws-sdk/s3-request-presigner",
      "@nestjs/common",
      "@nestjs/core",
      "@tanstack/react-query",
      "drizzle-orm",
      "drizzle-orm/pg-core",
      "drizzle-orm/mysql-core",
      "drizzle-orm/sqlite-core",
      "express",
      "react",
      "reflect-metadata",
      "rxjs",
      "zod"
    ]
  })
);
export {
  tsup_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidHN1cC5jb25maWcudHMiLCAiLi4vLi4vLi4vdG9vbGluZy9jb25maWcvdHN1cC5tanMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9faW5qZWN0ZWRfZmlsZW5hbWVfXyA9IFwiL1VzZXJzL21pY2hhZWxsYW0vRGVza3RvcC9DVmVudHVyZXMvYnVzaW5lc3MtbGlicy9wYWNrYWdlcy9ncm91cHMvZmlsZXMvdHN1cC5jb25maWcudHNcIjtjb25zdCBfX2luamVjdGVkX2Rpcm5hbWVfXyA9IFwiL1VzZXJzL21pY2hhZWxsYW0vRGVza3RvcC9DVmVudHVyZXMvYnVzaW5lc3MtbGlicy9wYWNrYWdlcy9ncm91cHMvZmlsZXNcIjtjb25zdCBfX2luamVjdGVkX2ltcG9ydF9tZXRhX3VybF9fID0gXCJmaWxlOi8vL1VzZXJzL21pY2hhZWxsYW0vRGVza3RvcC9DVmVudHVyZXMvYnVzaW5lc3MtbGlicy9wYWNrYWdlcy9ncm91cHMvZmlsZXMvdHN1cC5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tIFwidHN1cFwiO1xuaW1wb3J0IHsgZXJpc3RhY2tUc3VwT3B0aW9ucyB9IGZyb20gXCIuLi8uLi8uLi90b29saW5nL2NvbmZpZy90c3VwLm1qc1wiO1xuXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoXG4gIGVyaXN0YWNrVHN1cE9wdGlvbnMoe1xuICAgIGVudHJ5OiB7XG4gICAgICBcImZpbGUtbWFuYWdlci9pbmRleFwiOiBcInNyYy9maWxlLW1hbmFnZXIvaW5kZXgudHNcIixcbiAgICAgIFwiZmlsZS1tYW5hZ2VyL3MzL2luZGV4XCI6IFwic3JjL2ZpbGUtbWFuYWdlci9zMy9pbmRleC50c1wiLFxuICAgICAgXCJmaWxlLW1hbmFnZXIvdGVzdGluZy9pbmRleFwiOiBcInNyYy9maWxlLW1hbmFnZXIvdGVzdGluZy9pbmRleC50c1wiLFxuICAgICAgXCJmaWxlLW1hbmFnZXIvZHJpenpsZS9pbmRleFwiOiBcInNyYy9maWxlLW1hbmFnZXIvZHJpenpsZS9pbmRleC50c1wiLFxuICAgICAgXCJmaWxlLW1hbmFnZXIvcmVzdC9pbmRleFwiOiBcInNyYy9maWxlLW1hbmFnZXIvcmVzdC9pbmRleC50c1wiLFxuICAgICAgXCJmaWxlLW1hbmFnZXIvZXhwcmVzcy9pbmRleFwiOiBcInNyYy9maWxlLW1hbmFnZXIvZXhwcmVzcy9pbmRleC50c1wiLFxuICAgICAgXCJmaWxlLW1hbmFnZXIvbmVzdC9pbmRleFwiOiBcInNyYy9maWxlLW1hbmFnZXIvbmVzdC9pbmRleC50c1wiLFxuICAgICAgXCJmaWxlLW1hbmFnZXIvY2xpZW50L2luZGV4XCI6IFwic3JjL2ZpbGUtbWFuYWdlci9jbGllbnQvaW5kZXgudHNcIixcbiAgICAgIFwiZmlsZS1tYW5hZ2VyL3JlYWN0L2luZGV4XCI6IFwic3JjL2ZpbGUtbWFuYWdlci9yZWFjdC9pbmRleC50c1wiLFxuICAgICAgXCJmaWxlLW1hbmFnZXIvem9kL2luZGV4XCI6IFwic3JjL2ZpbGUtbWFuYWdlci96b2QvaW5kZXgudHNcIiwgICAgICBcInBkZi1yZW5kZXIvaW5kZXhcIjogXCJzcmMvcGRmLXJlbmRlci9pbmRleC50c1wiLFxuICAgICAgXCJzcHJlYWRzaGVldC1yZW5kZXIvaW5kZXhcIjogXCJzcmMvc3ByZWFkc2hlZXQtcmVuZGVyL2luZGV4LnRzXCIsXG4gICAgfSxcbiAgICBleHRlcm5hbDogW1xuICAgICAgXCJAZXJpc3RhY2svcHJpbWl0aXZlcy9lbnRpdHktaWRcIixcbiAgICAgIFwiQGVyaXN0YWNrL3ByaW1pdGl2ZXMvZW50aXR5LWlkL2RyaXp6bGVcIixcbiAgICAgIFwiQGVyaXN0YWNrL3J1bnRpbWUvc3RvcmUvYWRhcHRlcnNcIixcbiAgICAgIFwiQGF3cy1zZGsvY2xpZW50LXMzXCIsXG4gICAgICBcIkBhd3Mtc2RrL3MzLXJlcXVlc3QtcHJlc2lnbmVyXCIsXG4gICAgICBcIkBuZXN0anMvY29tbW9uXCIsXG4gICAgICBcIkBuZXN0anMvY29yZVwiLFxuICAgICAgXCJAdGFuc3RhY2svcmVhY3QtcXVlcnlcIixcbiAgICAgIFwiZHJpenpsZS1vcm1cIixcbiAgICAgIFwiZHJpenpsZS1vcm0vcGctY29yZVwiLFxuICAgICAgXCJkcml6emxlLW9ybS9teXNxbC1jb3JlXCIsXG4gICAgICBcImRyaXp6bGUtb3JtL3NxbGl0ZS1jb3JlXCIsXG4gICAgICBcImV4cHJlc3NcIixcbiAgICAgIFwicmVhY3RcIixcbiAgICAgIFwicmVmbGVjdC1tZXRhZGF0YVwiLFxuICAgICAgXCJyeGpzXCIsXG4gICAgICBcInpvZFwiLFxuICAgIF0sXG4gIH0pLFxuKTsiLCAiY29uc3QgX19pbmplY3RlZF9maWxlbmFtZV9fID0gXCIvVXNlcnMvbWljaGFlbGxhbS9EZXNrdG9wL0NWZW50dXJlcy9idXNpbmVzcy1saWJzL3Rvb2xpbmcvY29uZmlnL3RzdXAubWpzXCI7Y29uc3QgX19pbmplY3RlZF9kaXJuYW1lX18gPSBcIi9Vc2Vycy9taWNoYWVsbGFtL0Rlc2t0b3AvQ1ZlbnR1cmVzL2J1c2luZXNzLWxpYnMvdG9vbGluZy9jb25maWdcIjtjb25zdCBfX2luamVjdGVkX2ltcG9ydF9tZXRhX3VybF9fID0gXCJmaWxlOi8vL1VzZXJzL21pY2hhZWxsYW0vRGVza3RvcC9DVmVudHVyZXMvYnVzaW5lc3MtbGlicy90b29saW5nL2NvbmZpZy90c3VwLm1qc1wiOy8qKlxuICogU2hhcmVkIHRzdXAgb3B0aW9ucy4gQ2FsbGVycyBpbXBvcnQgYGRlZmluZUNvbmZpZ2AgZnJvbSBgdHN1cGAgaW4gdGhlIHBhY2thZ2VcbiAqIHNvIHRzdXAgcmVzb2x2ZXMgZnJvbSB0aGF0IHBhY2thZ2UuIGBlbnRyeWAgc3RheXMgcGVyIHBhY2thZ2UuIEV4dHJhIGtleXNcbiAqIChgYmFubmVyYCwgYHBsYXRmb3JtYCwgYHNoaW1zYCwgXHUyMDI2KSBwYXNzIHRocm91Z2ggYHJlc3RgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXJpc3RhY2tUc3VwT3B0aW9ucyhvcHRpb25zKSB7XG4gIGNvbnN0IHsgZW50cnksIGV4dGVybmFsLCAuLi5yZXN0IH0gPSBvcHRpb25zO1xuICByZXR1cm4ge1xuICAgIGVudHJ5LFxuICAgIGZvcm1hdDogW1wiZXNtXCIsIFwiY2pzXCJdLFxuICAgIGR0czogZmFsc2UsXG4gICAgc291cmNlbWFwOiB0cnVlLFxuICAgIGNsZWFuOiB0cnVlLFxuICAgIC4uLihleHRlcm5hbCA/IHsgZXh0ZXJuYWwgfSA6IHt9KSxcbiAgICAuLi5yZXN0LFxuICB9O1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFtVyxTQUFTLG9CQUFvQjs7O0FDS3pYLFNBQVMsb0JBQW9CLFNBQVM7QUFDM0MsUUFBTSxFQUFFLE9BQU8sVUFBVSxHQUFHLEtBQUssSUFBSTtBQUNyQyxTQUFPO0FBQUEsSUFDTDtBQUFBLElBQ0EsUUFBUSxDQUFDLE9BQU8sS0FBSztBQUFBLElBQ3JCLEtBQUs7QUFBQSxJQUNMLFdBQVc7QUFBQSxJQUNYLE9BQU87QUFBQSxJQUNQLEdBQUksV0FBVyxFQUFFLFNBQVMsSUFBSSxDQUFDO0FBQUEsSUFDL0IsR0FBRztBQUFBLEVBQ0w7QUFDRjs7O0FEYkEsSUFBTyxzQkFBUTtBQUFBLEVBQ2Isb0JBQW9CO0FBQUEsSUFDbEIsT0FBTztBQUFBLE1BQ0wsc0JBQXNCO0FBQUEsTUFDdEIseUJBQXlCO0FBQUEsTUFDekIsOEJBQThCO0FBQUEsTUFDOUIsOEJBQThCO0FBQUEsTUFDOUIsMkJBQTJCO0FBQUEsTUFDM0IsOEJBQThCO0FBQUEsTUFDOUIsMkJBQTJCO0FBQUEsTUFDM0IsNkJBQTZCO0FBQUEsTUFDN0IsNEJBQTRCO0FBQUEsTUFDNUIsMEJBQTBCO0FBQUEsTUFBc0Msb0JBQW9CO0FBQUEsTUFDcEYsNEJBQTRCO0FBQUEsSUFDOUI7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFBQSxFQUNGLENBQUM7QUFDSDsiLAogICJuYW1lcyI6IFtdCn0K
