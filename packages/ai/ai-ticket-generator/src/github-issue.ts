import type { BugTicket, SuggestionTicket, Ticket } from "./types.js";

export type GitHubIssueDraft = {
  title: string;
  labels: string[];
  body: string;
};

function bullets(items: string[] | undefined, empty = "_None yet._"): string {
  if (!items?.length) return empty;
  return items.map((item) => `- ${item}`).join("\n");
}

function checkboxHandoff(lines: string[]): string {
  return lines.map((line) => `- [ ] ${line}`).join("\n");
}

function footer(ticket: Ticket): string {
  return [
    "---",
    "",
    `<sub>Ticket id: <code>${ticket.id}</code> · Generated with <code>@eristack/ai-ticket-generator</code></sub>`,
  ].join("\n");
}

function renderBugBody(ticket: BugTicket): string {
  const b = ticket.body;
  const envLines = b.environment
    ? Object.entries({
        runtime: b.environment.runtime,
        os: b.environment.os,
        framework: b.environment.framework,
        ...b.environment.extra,
      })
        .filter(([, v]) => Boolean(v))
        .map(([k, v]) => `- **${k}:** ${v}`)
        .join("\n")
    : "";

  const logs = b.logs?.trim()
    ? `\`\`\`text\n${b.logs.trim().replace(/\n$/, "")}\n\`\`\``
    : "_None attached._";

  return [
    "### Summary",
    "",
    b.summary.trim(),
    "",
    "### Package",
    "",
    `- **npm:** \`${ticket.package}\``,
    b.version ? `- **observed version:** \`${b.version}\`` : null,
    ticket.reporter ? `- **reporter:** ${ticket.reporter}` : null,
    "",
    "### Scenario",
    "",
    b.scenario?.trim() || "_Not provided._",
    "",
    "### Steps to reproduce",
    "",
    bullets(b.stepsToReproduce),
    "",
    "### Expected",
    "",
    b.expected?.trim() || "_Not provided._",
    "",
    "### Actual",
    "",
    b.actual?.trim() || "_Not provided._",
    "",
    "### Impact",
    "",
    b.impact?.trim() || "_Not provided._",
    "",
    "### Environment",
    "",
    envLines || "_Not provided._",
    "",
    "### Logs",
    "",
    logs,
    "",
    "### Suspects",
    "",
    bullets(b.suspects),
    "",
    "### Fix plan",
    "",
    bullets(b.fixPlan, "_Maintainer / agent should draft after triage._"),
    "",
    "### Agent handoff",
    "",
    checkboxHandoff([
      `Load Intent skill(s) for \`${ticket.package}\`.`,
      "Reproduce from **Steps to reproduce** (or confirm cannot).",
      "Implement along **Fix plan**; keep scope to this package.",
      "Add/adjust tests; run package `test` + `typecheck`.",
      "Update docs/skills if behavior changes; add a Changeset for user-facing fixes.",
      "Link the fixing PR to this issue (`Fixes #…`).",
    ]),
    "",
    b.notes?.trim() ? `### Notes\n\n${b.notes.trim()}\n` : null,
    footer(ticket),
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function renderSuggestionBody(ticket: SuggestionTicket): string {
  const b = ticket.body;
  const feasibility = ticket.feasibility ?? b.feasibility ?? "needs-decision";

  const handoff =
    feasibility === "unlikely"
      ? "_Do not implement — explain out-of-scope or redirect._"
      : feasibility === "needs-decision"
        ? "_Wait for maintainer API/product decision before implementing._"
        : checkboxHandoff([
            `Load Intent skills for \`${ticket.package}\`.`,
            "Implement the sketch; prefer additive APIs.",
            "Update package docs + skills if the public surface changes.",
            "Run `pnpm sync` when skills/exports change (monorepo maintainers).",
            "Add a Changeset for user-facing changes.",
          ]);

  return [
    "### Summary",
    "",
    b.summary.trim(),
    "",
    "### Package",
    "",
    `- **npm:** \`${ticket.package}\``,
    `- **feasibility (first pass):** \`${feasibility}\``,
    ticket.reporter ? `- **reporter:** ${ticket.reporter}` : null,
    "",
    "### User story",
    "",
    b.userStory?.trim() || "_Not provided._",
    "",
    "### Proposed behavior",
    "",
    b.proposedBehavior?.trim() || "_Not provided._",
    "",
    "### Proposed API",
    "",
    b.proposedApi?.trim() || "_Not provided._",
    "",
    "### Feasibility rationale",
    "",
    b.feasibilityRationale?.trim() || "_Not provided._",
    "",
    "### Implementation sketch",
    "",
    bullets(b.implementationSketch, "_Fill when feasibility is possible or partial._"),
    "",
    "### Risks",
    "",
    bullets(b.risks),
    "",
    "### Alternatives",
    "",
    bullets(b.alternatives),
    "",
    "### Agent handoff",
    "",
    handoff,
    "",
    b.notes?.trim() ? `### Notes\n\n${b.notes.trim()}\n` : null,
    footer(ticket),
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function githubIssueTitle(ticket: Ticket): string {
  return `[${ticket.package}] ${ticket.title}`;
}

export function githubIssueLabels(ticket: Ticket): string[] {
  return ticket.kind === "bug" ? ["bug"] : ["enhancement"];
}

/** Markdown body for a new GitHub issue (no YAML frontmatter). */
export function renderGitHubIssueBody(ticket: Ticket): string {
  return ticket.kind === "bug" ? renderBugBody(ticket) : renderSuggestionBody(ticket);
}

export function draftGitHubIssue(ticket: Ticket): GitHubIssueDraft {
  return {
    title: githubIssueTitle(ticket),
    labels: githubIssueLabels(ticket),
    body: renderGitHubIssueBody(ticket),
  };
}

export function githubIssueFilename(ticket: Ticket): string {
  return `${ticket.id}.github-issue.md`;
}

export function githubIssueManifestFilename(ticket: Ticket): string {
  return `${ticket.id}.github-issue.json`;
}

/** Shell-safe `gh issue create` example for humans/agents. */
export function formatGhIssueCreateCommand(
  draft: GitHubIssueDraft,
  bodyFile: string,
  repo = "eristack/business-libs",
): string {
  const labelArgs = draft.labels.map((l) => `--label ${JSON.stringify(l)}`).join(" ");
  return `gh issue create --repo ${repo} --title ${JSON.stringify(draft.title)} --body-file ${JSON.stringify(bodyFile)} ${labelArgs}`.trim();
}
