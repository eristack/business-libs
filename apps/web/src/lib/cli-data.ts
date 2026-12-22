import cliDataJson from "../generated/cli.json";

export type CliOption = {
  value: string;
  offered: boolean;
  label: string;
  effect: string;
};

export type CliRequiresRule = {
  when: Record<string, string | boolean>;
  need?: Record<string, string | boolean>;
  needFollowUp?: string;
  reason: string;
};

export type CliConflictsRule = {
  when: Record<string, string | boolean>;
  reason: string;
};

export type CliFollowUp = {
  id: string;
  parent?: string;
  when?: Record<string, string | boolean>;
  question: string;
  multi: boolean;
  options: CliOption[];
  default: unknown;
  requires: CliRequiresRule[];
  conflicts: CliConflictsRule[];
};

export type CliProjectField = {
  id: string;
  kind: string;
  required: boolean;
  default: unknown;
  note?: string;
};

export type CliQuestion = {
  id: string;
  question: string;
  multi: boolean;
  options: CliOption[];
  default: unknown;
  requires: CliRequiresRule[];
  conflicts: CliConflictsRule[];
  followUps?: CliFollowUp[];
  fields?: CliProjectField[];
};

export type CliExample = {
  id: string;
  title: string;
  answers: Record<string, unknown>;
};

export type CliStandard = {
  id: string;
  title: string;
  rule: string;
};

export type CliData = {
  kind: string;
  schemaVersion: string;
  notOfferedReason: string;
  layerOrder: string[];
  questions: CliQuestion[];
  followUps: CliFollowUp[];
  examples: CliExample[];
  standards: CliStandard[];
};

export const cliData = cliDataJson as unknown as CliData;

export function cliMenus(): Array<CliQuestion | CliFollowUp> {
  return [
    ...cliData.questions,
    ...cliData.followUps,
    ...cliData.questions.flatMap((question) => question.followUps ?? []),
  ];
}

export function cliQuestion(id: string): CliQuestion | undefined {
  return cliData.questions.find((question) => question.id === id);
}
