"use client";

import { useActionState } from "react";
import { adminLoginAction } from "@/app/admin/actions";

export function AdminLogin({ disabledMessage }: { disabledMessage?: string }) {
  const [state, formAction, pending] = useActionState(adminLoginAction, undefined);

  if (disabledMessage) {
    return (
      <div className="mx-auto max-w-md rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="text-[var(--foreground)]">{disabledMessage}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] p-8">
      <h1 className="type-display-sm text-[var(--foreground)]">Sign in</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Private admin area. Not indexed.
      </p>
      <form action={formAction} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span>Password</span>
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-[var(--foreground)]"
          />
        </label>
        {state?.error ? (
          <p className="text-sm text-red-400" role="alert">
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--radius-control)] bg-[var(--brand-primary-action)] px-4 py-2 text-[var(--on-primary)] disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}