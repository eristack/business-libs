import { expectTypeOf } from "vitest";
import {
  createPgsqlJwtAuthRefreshTokensTable,
  type PgsqlJwtAuthRefreshTokensTable,
} from "./generated-samples/jwt-auth-refresh-tokens.js";

type RefreshSelect = {
  id: string;
  subject: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  replacedByTokenId: string | null;
  claims: Record<string, unknown> | null;
};

declare const pgRefresh: PgsqlJwtAuthRefreshTokensTable;
expectTypeOf(pgRefresh.$inferSelect).toEqualTypeOf<RefreshSelect>();
expectTypeOf(createPgsqlJwtAuthRefreshTokensTable().$inferSelect).toEqualTypeOf<RefreshSelect>();