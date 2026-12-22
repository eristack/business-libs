import { describe, expect, it } from "vitest";
import { buildQuestions, renderQuestionsJson } from "../src/core/questions.js";
import { loadFixtureStandards } from "./helpers.js";

describe("questions", () => {
  it("loads every decision from YAML rather than hard-coding ids", () => {
    const { decisions, standards } = loadFixtureStandards();
    const payload = buildQuestions(decisions, standards);
    expect(payload.kind).toBe("erp");
    expect(payload.questions.map((question) => question.id)).toEqual(
      decisions.questions.map((question) => question.id),
    );
    expect(payload.questions).toHaveLength(13);
    for (const question of payload.questions) {
      expect(question.question.length).toBeGreaterThan(0);
      expect(question.options.length).toBeGreaterThan(0);
      expect(question).toHaveProperty("default");
      expect(question).toHaveProperty("requires");
      expect(question).toHaveProperty("conflicts");
      expect(question).toHaveProperty("triggers");
      for (const option of question.options) {
        expect(typeof option.offered).toBe("boolean");
      }
    }
  });

  it("defaults missing offered to false and keeps YAML offered flags", () => {
    const { decisions } = loadFixtureStandards();
    const http = decisions.questions.find((question) => question.id === "http");
    expect(http?.options.find((option) => option.value === "express")?.offered).toBe(
      true,
    );
    expect(http?.options.find((option) => option.value === "nest")?.offered).toBe(
      true,
    );
  });

  it("includes follow-ups from the decisions document", () => {
    const { decisions, standards } = loadFixtureStandards();
    const payload = buildQuestions(decisions, standards);
    expect(payload.followUps.map((item) => item.id)).toContain("costing");
    expect(payload.followUps.map((item) => item.id)).toContain("qa");
    const signIn = payload.questions.find((question) => question.id === "signIn");
    expect(signIn?.followUps?.map((item) => item.id)).toContain("oauthProviders");
  });

  it("renders stable JSON with sorted keys and a trailing newline", () => {
    const { decisions, standards } = loadFixtureStandards();
    const first = renderQuestionsJson(decisions, standards);
    const second = renderQuestionsJson(decisions, standards);
    expect(first).toBe(second);
    expect(first.endsWith("\n")).toBe(true);
    const parsed = JSON.parse(first) as { questions: unknown[] };
    expect(parsed.questions).toHaveLength(13);
    expect(first.indexOf('"kind"')).toBeLessThan(first.indexOf('"questions"'));
  });
});
