import { loadStandards } from "../src/node/fs.js";
import { normalizeAnswers } from "../src/core/answers.js";
import type { DecisionsDoc, StandardsDoc } from "../src/core/types.js";

export function loadFixtureStandards(): {
  decisions: DecisionsDoc;
  standards: StandardsDoc;
} {
  const loaded = loadStandards();
  return { decisions: loaded.decisions, standards: loaded.standards };
}

export function resolveExample(
  decisions: DecisionsDoc,
  exampleId: string,
) {
  const example = decisions.examples.find((item) => item.id === exampleId);
  if (!example) throw new Error(`missing example ${exampleId}`);
  return normalizeAnswers(example.answers, decisions, { useDefaults: true });
}
