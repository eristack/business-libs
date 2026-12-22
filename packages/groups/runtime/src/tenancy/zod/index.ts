import { z } from "zod";

import {
  DEFAULT_RESERVED_TENANT_LABELS,
  parseTenantKey,
  type TenantKey,
} from "../core/keys.js";
import type { TenantStatus } from "../core/types.js";

const TENANT_KEY_PATTERN = /^[a-z][a-z0-9-]{1,30}$/;

const TENANT_STATUSES = [
  "provisioning",
  "active",
  "suspended",
  "deleting",
] as const satisfies readonly TenantStatus[];

function tenantKeyFailure(raw: string): string | null {
  if (raw.length < 2) {
    return "tenant key must be 2–31 characters (too short)";
  }
  if (raw.length > 31) {
    return "tenant key must be 2–31 characters (too long)";
  }
  if (/\s/.test(raw)) {
    return "tenant key cannot contain whitespace";
  }
  if (raw !== raw.toLowerCase()) {
    return "tenant key must be lowercase";
  }
  if (!/^[a-z]/.test(raw)) {
    return "tenant key must start with a letter";
  }
  if (raw.includes("_")) {
    return "tenant key cannot contain underscores";
  }
  if (raw.includes("--")) {
    return "tenant key cannot contain consecutive hyphens";
  }
  if (raw.startsWith("-")) {
    return "tenant key cannot start with a hyphen";
  }
  if (raw.endsWith("-")) {
    return "tenant key cannot end with a hyphen";
  }
  if (!TENANT_KEY_PATTERN.test(raw)) {
    return "tenant key may only contain a-z, 0-9, and hyphens";
  }
  if (DEFAULT_RESERVED_TENANT_LABELS.includes(raw)) {
    return `tenant key is reserved: ${raw}`;
  }
  return null;
}

export const tenantKeySchema = z.string().transform((raw, ctx): TenantKey => {
  const failure = tenantKeyFailure(raw);
  if (failure) {
    ctx.addIssue({ code: "custom", message: failure });
    return z.NEVER;
  }
  return parseTenantKey(raw);
});

export const tenantStatusSchema = z.enum(TENANT_STATUSES);

const isoTimestampSchema = z.string().refine(
  (value) => {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) && value.includes("T");
  },
  { message: "timestamp must be an ISO-8601 string" },
);

export const tenantRecordSchema = z.object({
  key: tenantKeySchema,
  name: z.string(),
  status: tenantStatusSchema,
  createdAt: isoTimestampSchema,
  updatedAt: isoTimestampSchema,
  meta: z.record(z.string(), z.unknown()),
});

export const provisionTenantInputSchema = z.object({
  key: tenantKeySchema,
  name: z.string().min(1).max(120),
  meta: z.record(z.string(), z.unknown()).optional(),
});
