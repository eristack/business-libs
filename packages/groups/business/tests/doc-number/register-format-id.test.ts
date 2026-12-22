import { describe, expect, it } from "vitest";
import { createDocNumber } from "../../src/doc-number/index.js";
import {
  createMemoryFormatStore,
  createMemorySequenceStore,
} from "../../src/doc-number/testing/index.js";

function doc() {
  return createDocNumber({
    formats: createMemoryFormatStore(),
    sequences: createMemorySequenceStore(),
    clock: () => new Date("2026-08-11T00:00:00.000Z"),
  });
}

describe("registerFormat id", () => {
  it("accepts an opaque slug and reads it back", async () => {
    const api = doc();
    const record = await api.registerFormat({
      id: "fmt-job",
      entityKey: "job",
      pattern: "JOB-{SEQ:4}",
    });
    expect(record.id).toBe("fmt-job");
    expect(await api.getFormatById("fmt-job")).toMatchObject({
      id: "fmt-job",
      entityKey: "job",
    });
  });

  it("generates an id when none is supplied", async () => {
    const api = doc();
    const record = await api.registerFormat({
      entityKey: "invoice",
      pattern: "INV-{SEQ:3}",
    });
    expect(record.id.length).toBeGreaterThan(0);
    expect(record.id.length).toBeLessThanOrEqual(64);
    expect(record.id).toBe(record.id.trim());
    expect(await api.getFormatById(record.id)).toMatchObject({ id: record.id });
  });

  it.each([
    ["", "empty"],
    ["   ", "whitespace"],
    [" fmt-job", "leading space"],
    ["fmt-job ", "trailing space"],
    ["x".repeat(65), "longer than 64"],
  ])("rejects %s id (%s) with DOC_NUMBER_FORMAT_ID_INVALID", async (id) => {
    const api = doc();
    await expect(
      api.registerFormat({
        id,
        entityKey: "job",
        pattern: "JOB-{SEQ:4}",
      }),
    ).rejects.toMatchObject({ code: "DOC_NUMBER_FORMAT_ID_INVALID" });
  });

  it("accepts a 64-character id", async () => {
    const api = doc();
    const id = "a".repeat(64);
    const record = await api.registerFormat({
      id,
      entityKey: "job",
      pattern: "JOB-{SEQ:4}",
    });
    expect(record.id).toBe(id);
  });
});
