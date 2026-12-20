export type AdminConfig =
  | { mode: "disabled"; message: string }
  | {
      mode: "ready";
      password: string;
      sessionSecret: string;
    };

export function getAdminConfig(): AdminConfig {
  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  const sessionSecret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (!password || !sessionSecret) {
    return {
      mode: "disabled",
      message:
        "Admin disabled: set ADMIN_PASSWORD and ADMIN_SESSION_SECRET",
    };
  }
  if (sessionSecret.length < 32) {
    return {
      mode: "disabled",
      message:
        "Admin disabled: ADMIN_SESSION_SECRET must be at least 32 characters",
    };
  }
  return { mode: "ready", password, sessionSecret };
}

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}