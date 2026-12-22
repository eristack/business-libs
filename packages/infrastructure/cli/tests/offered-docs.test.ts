import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { asDecisions } from "../src/core/schema.js";
import type { DecisionOption, DecisionsDoc, FollowUp, Question } from "../src/core/types.js";
import { loadFixtureStandards } from "./helpers.js";

const docsPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../docs/getting-started.md",
);

function menus(decisions: DecisionsDoc): Array<Question | FollowUp> {
  return [
    ...decisions.questions,
    ...decisions.followUps,
    ...decisions.questions.flatMap((question) => question.followUps ?? []),
  ];
}

function offeredTokens(decisions: DecisionsDoc): string[] {
  const tokens: string[] = [];
  for (const menu of menus(decisions)) {
    const offered = menu.options
      .filter((option: DecisionOption) => option.offered)
      .map((option) => option.value)
      .sort();
    if (offered.length === 0) {
      tokens.push(`${menu.id}=[]`);
      continue;
    }
    for (const value of offered) tokens.push(`${menu.id}=${value}`);
  }
  return tokens.sort();
}

function docsOfferedTokens(markdown: string): string[] {
  const start = markdown.indexOf("## Phase 1 answers");
  const end = markdown.indexOf("\n## ", start + 1);
  const section = markdown.slice(start, end === -1 ? undefined : end);
  return [...section.matchAll(/`([A-Za-z][A-Za-z0-9]*=(?:\[\]|[A-Za-z0-9-]+))`/g)]
    .map((match) => match[1]!)
    .sort();
}

describe("offered docs", () => {
  it("keeps getting-started Phase 1 answers aligned with decisions.yaml", () => {
    const { decisions } = loadFixtureStandards();
    const docs = readFileSync(docsPath, "utf8");
    expect(docsOfferedTokens(docs)).toEqual(offeredTokens(decisions));
  });

  it("defaults a missing offered field to false", () => {
    const parsed = asDecisions({
      kind: "erp",
      schemaVersion: "1",
      questions: [
        {
          id: "http",
          question: "Which HTTP framework?",
          options: [
            {
              value: "express",
              label: "Express",
              effect: "Express API",
            },
          ],
          default: "express",
        },
      ],
    });
    expect(parsed.questions[0]?.options[0]?.offered).toBe(false);
  });
});
