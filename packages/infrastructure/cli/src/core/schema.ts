import { CliError } from "./errors.js";
import type {
  ConflictsRule,
  DecisionExample,
  DecisionOption,
  DecisionsDoc,
  FollowUp,
  ProjectField,
  Question,
  RequiresRule,
  StandardEntry,
  StandardsDoc,
} from "./types.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new CliError("ANSWERS_INVALID", `${field} must be a string`);
  }
  return value;
}

function asOffered(value: unknown, field: string): boolean {
  if (value === undefined) return false;
  if (typeof value !== "boolean") {
    throw new CliError("ANSWERS_INVALID", `${field} must be a boolean`);
  }
  return value;
}

function asOptions(value: unknown, field: string): DecisionOption[] {
  if (!Array.isArray(value)) {
    throw new CliError("ANSWERS_INVALID", `${field} must be an array`);
  }
  return value.map((item, index) => {
    if (!isRecord(item)) {
      throw new CliError("ANSWERS_INVALID", `${field}[${index}] must be an object`);
    }
    return {
      effect: asString(item.effect, `${field}[${index}].effect`).trim(),
      label: asString(item.label, `${field}[${index}].label`),
      offered: asOffered(item.offered, `${field}[${index}].offered`),
      value: asString(item.value, `${field}[${index}].value`),
    };
  });
}

function asRequires(value: unknown): RequiresRule[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new CliError("ANSWERS_INVALID", "requires must be an array");
  }
  return value.map((item, index) => {
    if (!isRecord(item) || !isRecord(item.when)) {
      throw new CliError("ANSWERS_INVALID", `requires[${index}] is invalid`);
    }
    const rule: RequiresRule = {
      reason: asString(item.reason, `requires[${index}].reason`),
      when: item.when as RequiresRule["when"],
    };
    if (isRecord(item.need)) rule.need = item.need as RequiresRule["need"];
    if (typeof item.needFollowUp === "string") rule.needFollowUp = item.needFollowUp;
    return rule;
  });
}

function asConflicts(value: unknown): ConflictsRule[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new CliError("ANSWERS_INVALID", "conflicts must be an array");
  }
  return value.map((item, index) => {
    if (!isRecord(item) || !isRecord(item.when)) {
      throw new CliError("ANSWERS_INVALID", `conflicts[${index}] is invalid`);
    }
    return {
      reason: asString(item.reason, `conflicts[${index}].reason`),
      when: item.when as ConflictsRule["when"],
    };
  });
}

function asFollowUp(value: unknown, field: string): FollowUp {
  if (!isRecord(value)) {
    throw new CliError("ANSWERS_INVALID", `${field} must be an object`);
  }
  const followUp: FollowUp = {
    default: value.default,
    id: asString(value.id, `${field}.id`),
    options: asOptions(value.options, `${field}.options`),
    question: asString(value.question, `${field}.question`),
  };
  if (typeof value.parent === "string") followUp.parent = value.parent;
  if (isRecord(value.when)) followUp.when = value.when as FollowUp["when"];
  if (typeof value.multi === "boolean") followUp.multi = value.multi;
  if (value.requires !== undefined) followUp.requires = asRequires(value.requires);
  if (value.conflicts !== undefined) followUp.conflicts = asConflicts(value.conflicts);
  if (Array.isArray(value.triggers)) {
    followUp.triggers = value.triggers.map(String);
  }
  return followUp;
}

function asQuestion(value: unknown, index: number): Question {
  if (!isRecord(value)) {
    throw new CliError("ANSWERS_INVALID", `questions[${index}] must be an object`);
  }
  const question: Question = {
    conflicts: asConflicts(value.conflicts),
    default: value.default,
    id: asString(value.id, `questions[${index}].id`),
    options: asOptions(value.options, `questions[${index}].options`),
    question: asString(value.question, `questions[${index}].question`),
    requires: asRequires(value.requires),
    triggers: Array.isArray(value.triggers) ? value.triggers.map(String) : [],
  };
  if (typeof value.multi === "boolean") question.multi = value.multi;
  if (Array.isArray(value.followUps)) {
    question.followUps = value.followUps.map((item, followIndex) =>
      asFollowUp(item, `questions[${index}].followUps[${followIndex}]`),
    );
  }
  if (Array.isArray(value.fields)) {
    question.fields = value.fields.map((item, fieldIndex) => {
      if (!isRecord(item)) {
        throw new CliError(
          "ANSWERS_INVALID",
          `questions[${index}].fields[${fieldIndex}] must be an object`,
        );
      }
      const field: ProjectField = {
        id: asString(item.id, `fields[${fieldIndex}].id`),
        kind: asString(item.kind, `fields[${fieldIndex}].kind`),
      };
      if (typeof item.required === "boolean") field.required = item.required;
      if ("default" in item) field.default = item.default;
      if (typeof item.note === "string") field.note = item.note;
      return field;
    });
  }
  return question;
}

function asExample(value: unknown, index: number): DecisionExample {
  if (!isRecord(value) || !isRecord(value.answers) || !isRecord(value.expect)) {
    throw new CliError("ANSWERS_INVALID", `examples[${index}] is invalid`);
  }
  return {
    answers: value.answers,
    expect: {
      ok: Boolean(value.expect.ok),
      ...(Array.isArray(value.expect.layers)
        ? { layers: value.expect.layers.map(String) }
        : {}),
      ...(Array.isArray(value.expect.omitted)
        ? { omitted: value.expect.omitted.map(String) }
        : {}),
      ...(Array.isArray(value.expect.warnings)
        ? { warnings: value.expect.warnings.map(String) }
        : {}),
      ...(typeof value.expect.code === "string" ? { code: value.expect.code } : {}),
      ...(typeof value.expect.reason === "string"
        ? { reason: value.expect.reason }
        : {}),
    },
    id: asString(value.id, `examples[${index}].id`),
    title: asString(value.title, `examples[${index}].title`),
  };
}

export function asDecisions(raw: unknown): DecisionsDoc {
  if (!isRecord(raw) || !Array.isArray(raw.questions)) {
    throw new CliError("ANSWERS_INVALID", "decisions.yaml is missing questions");
  }
  return {
    examples: Array.isArray(raw.examples)
      ? raw.examples.map((item, index) => asExample(item, index))
      : [],
    followUps: Array.isArray(raw.followUps)
      ? raw.followUps.map((item, index) => asFollowUp(item, `followUps[${index}]`))
      : [],
    kind: asString(raw.kind, "kind"),
    questions: raw.questions.map((item, index) => asQuestion(item, index)),
    schemaVersion: asString(raw.schemaVersion, "schemaVersion"),
    ...(typeof raw.status === "string" ? { status: raw.status } : {}),
  };
}

export function asStandards(raw: unknown): StandardsDoc {
  if (!isRecord(raw) || !Array.isArray(raw.standards) || !isRecord(raw.ids)) {
    throw new CliError("ANSWERS_INVALID", "erp-standards.yaml is invalid");
  }
  const standards: StandardEntry[] = raw.standards.map((item, index) => {
    if (!isRecord(item)) {
      throw new CliError("ANSWERS_INVALID", `standards[${index}] must be an object`);
    }
    return {
      doctorCheck: asString(item.doctorCheck, `standards[${index}].doctorCheck`).trim(),
      enforcedBy: asString(item.enforcedBy, `standards[${index}].enforcedBy`),
      id: asString(item.id, `standards[${index}].id`),
      packages: Array.isArray(item.packages) ? item.packages.map(String) : [],
      rule: asString(item.rule, `standards[${index}].rule`),
      skills: Array.isArray(item.skills) ? item.skills.map(String) : [],
      title: asString(item.title, `standards[${index}].title`),
    };
  });
  return {
    ids: {
      appSupplied: asString(raw.ids.appSupplied, "ids.appSupplied"),
      libraryGenerated: asString(raw.ids.libraryGenerated, "ids.libraryGenerated"),
      note: asString(raw.ids.note, "ids.note").trim(),
    },
    kind: asString(raw.kind, "kind"),
    standards,
    version: asString(raw.version, "version"),
    ...(typeof raw.status === "string" ? { status: raw.status } : {}),
  };
}
