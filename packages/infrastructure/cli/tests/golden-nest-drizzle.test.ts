import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function composeMinimalNestDrizzle() {
  const { decisions, standards } = loadFixtureStandards();
  const answers = {
    ...resolveExample(decisions, "minimal-api-express-drizzle"),
    http: "nest",
    project: {
      ...resolveExample(decisions, "minimal-api-express-drizzle").project,
      name: "minimal-nest",
    },
  };
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

describe("golden nest drizzle", () => {
  it("includes Nest registerAsync modules and explicit @Inject constructors", () => {
    const { resolved, tree } = composeMinimalNestDrizzle();
    expect(resolved.layers).toEqual([
      "base",
      "http-nest",
      "orm-drizzle",
      "module-documents",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("apps/api/src/main.ts");
    expect(files).toContain("apps/api/src/app.module.ts");
    expect(files).toContain("apps/api/src/documents.controller.ts");
    expect(files).toContain("apps/api/api/index.ts");
    expect(tree["apps/api/src/app.ts"]).toContain("NestFactory");
    expect(tree["apps/api/src/app.module.ts"]).toContain("JwtAuthModule.registerAsync");
    // Its routes change document numbers and check no sign-in.
    expect(tree["apps/api/src/app.module.ts"]).not.toContain("DocNumberModule");
    expect(tree["apps/api/src/app.ts"]).toContain('app.use("/auth", createAuthLimit())');
    expect(tree["apps/api/src/rbac.module.ts"]).toContain("registerAsync");
    expect(tree["apps/api/src/idempotency.interceptor.ts"]).toContain(
      "IdempotencyInterceptor",
    );
    expect(tree["apps/api/src/health.module.ts"]).toContain("HEALTH_REGISTRY");
    expect(tree["apps/api/src/documents.controller.ts"]).toContain("@Inject(APP_DATABASE)");
    expect(tree["apps/api/src/auth.controller.ts"]).toContain("@Inject(JWT_AUTH)");
    expect(tree["apps/api/package.json"]).toContain("@nestjs/common");
    expect(tree["apps/api/tsconfig.json"]).toContain("emitDecoratorMetadata");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/access#jwt-auth-adapters",
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("createMemory");
    expect(joined).not.toMatch(/JWT_ACCESS_SECRET\s*\?\?/);
    expect(joined).not.toContain("wrapIdempotentHandler");
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composeMinimalNestDrizzle().tree)).toBe(
      serializeTree(composeMinimalNestDrizzle().tree),
    );
  });
});
