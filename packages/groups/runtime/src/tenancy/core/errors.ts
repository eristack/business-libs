export class TenantError extends Error {
  readonly code: string;
  readonly status: number;
  readonly key?: string;

  constructor(code: string, status: number, message: string, key?: string) {
    super(message);
    this.name = "TenantError";
    this.code = code;
    this.status = status;
    if (key !== undefined) this.key = key;
  }
}

export class TenantKeyError extends TenantError {
  readonly code = "INVALID_TENANT_KEY" as const;
  readonly status = 400 as const;

  constructor(readonly key: string, message = `Invalid tenant key: ${key}`) {
    super("INVALID_TENANT_KEY", 400, message, key);
    this.name = "TenantKeyError";
  }
}

export class TenantMissingError extends TenantError {
  readonly code = "TENANT_MISSING" as const;
  readonly status = 400 as const;

  constructor(message = "Tenant is missing from the current context") {
    super("TENANT_MISSING", 400, message);
    this.name = "TenantMissingError";
  }
}

export class TenantNotFoundError extends TenantError {
  readonly code = "TENANT_NOT_FOUND" as const;
  readonly status = 404 as const;

  constructor(readonly key: string, message = `Tenant not found: ${key}`) {
    super("TENANT_NOT_FOUND", 404, message, key);
    this.name = "TenantNotFoundError";
  }
}

export class TenantSuspendedError extends TenantError {
  readonly code = "TENANT_SUSPENDED" as const;
  readonly status = 423 as const;

  constructor(readonly key: string, message = `Tenant is suspended: ${key}`) {
    super("TENANT_SUSPENDED", 423, message, key);
    this.name = "TenantSuspendedError";
  }
}

export class TenantBusyError extends TenantError {
  readonly code = "TENANT_BUSY" as const;
  readonly status = 409 as const;

  constructor(readonly key: string, message = `Tenant is provisioning: ${key}`) {
    super("TENANT_BUSY", 409, message, key);
    this.name = "TenantBusyError";
  }
}

export function isTenantError(error: unknown): error is TenantError {
  return error instanceof TenantError;
}

export function mapTenantError(err: unknown): {
  status: number;
  body: { error: string; message: string; tenant?: string };
} | null {
  if (!isTenantError(err)) return null;
  return {
    status: err.status,
    body: {
      error: err.code,
      message: err.message,
      ...(err.key !== undefined ? { tenant: err.key } : {}),
    },
  };
}
