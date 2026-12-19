import {
  createDataGrid,
  type DataGridQueryInput,
  type DataGridResult,
} from "@eristack/runtime/data-grid";
import { sessionDataGridSchema } from "../core/session-grid.js";
import type { AuthSession, JwtAuth } from "../core/types.js";

export { sessionDataGridSchema } from "../core/session-grid.js";

/**
 * Server-side sessions grid: `listActiveSessions` then in-memory filter/sort/page.
 * Equivalent to the deprecated `jwtAuth.listSessions`.
 */
export async function listSessionsGrid(
  jwtAuth: Pick<JwtAuth, "listActiveSessions">,
  subject: string,
  query?: DataGridQueryInput,
): Promise<DataGridResult<AuthSession>> {
  const sessions = await jwtAuth.listActiveSessions(subject);
  return createDataGrid(sessionDataGridSchema).applyInMemory(sessions, query);
}

