import fs from "node:fs";
import path from "node:path";
import type { Ticket } from "./types.js";
import {
  draftGitHubIssue,
  formatGhIssueCreateCommand,
  githubIssueFilename,
  githubIssueManifestFilename,
  renderGitHubIssueBody,
} from "./github-issue.js";
import { renderTicketMarkdown, ticketFilename } from "./render.js";

export const DEFAULT_TICKETS_DIR = path.join(".eristack", "tickets");

export type WriteTicketResult = {
  portablePath: string;
  githubBodyPath?: string;
  githubManifestPath?: string;
  github?: {
    title: string;
    labels: string[];
    ghCommand: string;
  };
};

export function resolveTicketsDir(cwd: string, override?: string): string {
  return path.resolve(cwd, override ?? DEFAULT_TICKETS_DIR);
}

export type WriteTicketOptions = {
  ticketsDir?: string;
  /** When true (default), also write `.github-issue.md` + manifest for `gh issue create`. */
  github?: boolean;
  githubRepo?: string;
  /** When true, skip the legacy portable `.md` attach file. */
  githubOnly?: boolean;
};

/** Write ticket files; returns paths and a ready `gh issue create` command. */
export function writeTicketFile(
  cwd: string,
  ticket: Ticket,
  options?: WriteTicketOptions,
): WriteTicketResult {
  const dir = resolveTicketsDir(cwd, options?.ticketsDir);
  fs.mkdirSync(dir, { recursive: true });

  const withGithub = options?.github !== false;
  const githubOnly = options?.githubOnly === true;
  let portablePath = "";
  if (!githubOnly) {
    portablePath = path.join(dir, ticketFilename(ticket));
    fs.writeFileSync(portablePath, `${renderTicketMarkdown(ticket).trimEnd()}\n`, "utf8");
  }

  let githubBodyPath: string | undefined;
  let githubManifestPath: string | undefined;
  let github: WriteTicketResult["github"];

  if (withGithub) {
    const draft = draftGitHubIssue(ticket);
    githubBodyPath = path.join(dir, githubIssueFilename(ticket));
    fs.writeFileSync(githubBodyPath, `${renderGitHubIssueBody(ticket).trimEnd()}\n`, "utf8");
    const ghCommand = formatGhIssueCreateCommand(
      draft,
      githubBodyPath,
      options?.githubRepo,
    );
    githubManifestPath = path.join(dir, githubIssueManifestFilename(ticket));
    fs.writeFileSync(
      githubManifestPath,
      `${JSON.stringify({ ...draft, bodyFile: githubBodyPath, ghCommand }, null, 2)}\n`,
      "utf8",
    );
    github = { title: draft.title, labels: draft.labels, ghCommand };
  }

  return {
    portablePath,
    githubBodyPath,
    githubManifestPath,
    github,
  };
}
