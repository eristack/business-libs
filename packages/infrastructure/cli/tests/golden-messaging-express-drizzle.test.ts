import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function composeMessagingExpressDrizzle() {
  const { decisions, standards } = loadFixtureStandards();
  const answers = {
    ...resolveExample(decisions, "minimal-api-express-drizzle"),
    modules: ["documents", "messaging"],
  };
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

describe("golden messaging express drizzle", () => {
  it("maps modules documents+messaging onto Express Drizzle comms files", () => {
    const { resolved, tree } = composeMessagingExpressDrizzle();
    expect(resolved.layers).toEqual([
      "base",
      "http-express",
      "orm-drizzle",
      "module-documents",
      "module-messaging",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("packages/domain/src/messaging.ts");
    expect(tree["packages/db/src/schema.ts"]).toContain("createCommsTables");
    expect(tree["apps/api/src/messaging-http.ts"]).toContain("createMemoryCommsDriver");
    expect(tree["apps/api/src/messaging-http.ts"]).toContain("createDrizzleCommsStore");
    expect(tree["apps/api/src/messaging-http.ts"]).toContain("/outbox/deliver");
    expect(tree["apps/api/src/messaging-http.ts"]).toContain("DOCUMENT_PUBLISHED_MESSAGE_TYPE");
    expect(tree["packages/domain/src/messaging.ts"]).toContain("email.document.published");
    expect(tree["packages/domain/src/messaging.ts"]).toContain("escapeHtml: true");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/messaging#comms-core",
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("createMemoryCommsStore");
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composeMessagingExpressDrizzle().tree)).toBe(
      serializeTree(composeMessagingExpressDrizzle().tree),
    );
  });
});
