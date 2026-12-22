import { stableStringify } from "./hash.js";
import type { DecisionsDoc, FollowUp, Question, StandardsDoc } from "./types.js";

export type QuestionsPayload = {
  followUps: FollowUp[];
  kind: string;
  questions: Array<{
    conflicts: Question["conflicts"];
    default: unknown;
    fields?: Question["fields"];
    followUps?: FollowUp[];
    id: string;
    multi: boolean;
    options: Question["options"];
    question: string;
    requires: Question["requires"];
    triggers: string[];
  }>;
  schemaVersion: string;
  standardsVersion: string;
};

export function buildQuestions(
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): QuestionsPayload {
  return {
    followUps: decisions.followUps,
    kind: decisions.kind,
    questions: decisions.questions.map((question) => ({
      conflicts: question.conflicts,
      default: question.default,
      ...(question.fields ? { fields: question.fields } : {}),
      ...(question.followUps ? { followUps: question.followUps } : {}),
      id: question.id,
      multi: Boolean(question.multi),
      options: question.options,
      question: question.question,
      requires: question.requires,
      triggers: question.triggers,
    })),
    schemaVersion: decisions.schemaVersion,
    standardsVersion: standards.version,
  };
}

export function renderQuestionsJson(
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): string {
  return stableStringify(buildQuestions(decisions, standards));
}
