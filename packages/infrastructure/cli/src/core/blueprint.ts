import { stableStringify } from "./hash.js";
import {
  BLUEPRINT_VERSION,
  type Blueprint,
  type ResolvedAnswers,
  type StandardsDoc,
} from "./types.js";

export function toBlueprint(
  answers: ResolvedAnswers,
  standards: StandardsDoc,
  installed: string[],
): Blueprint {
  const sibling = answers.sibling === "none" ? null : answers.sibling;
  const blueprint: Blueprint = {
    answers: {
      archetype: answers.archetype,
      authorization: answers.authorization,
      buildOrder: answers.buildOrder,
      deploy: answers.deploy,
      frontend: answers.frontend,
      http: answers.http,
      modules: [...answers.modules].sort(),
      orm: {
        primary: answers.orm,
        sibling,
      },
      project: {
        extraLocales: [...answers.project.extraLocales].sort(),
        gitInit: answers.project.gitInit,
        install: answers.project.install,
        name: answers.project.name,
        scope: answers.project.scope,
      },
      signIn: [...answers.signIn].sort(),
      tenancy: {
        gateway: answers.gateway,
        mode: answers.tenancy,
      },
    },
    blueprint: BLUEPRINT_VERSION,
    installed: [...installed].sort(),
    kind: standards.kind,
    standards: standards.version,
  };
  if (answers.costing) blueprint.answers.costing = answers.costing;
  if (answers.oauthProviders) {
    blueprint.answers.oauthProviders = [...answers.oauthProviders].sort();
  }
  if (answers.qa) blueprint.answers.qa = answers.qa;
  return blueprint;
}

export function renderBlueprint(blueprint: Blueprint): string {
  return stableStringify(blueprint);
}

export function parseBlueprint(text: string): Blueprint {
  return JSON.parse(text) as Blueprint;
}
