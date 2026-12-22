import { useJwtAuth } from "@eristack/access/jwt-auth/react";
import { FormField } from "@eristack/ui/form-ui";
import { useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { t, type AppLocale } from "../i18n.js";

export function LoginPage({ locale }: { locale: AppLocale }) {
  const auth = useJwtAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await auth.login({ username, password });
      await navigate({ to: "/documents" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Login failed");
    }
  }

  async function onRegister() {
    setError(null);
    const response = await fetch("/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password, displayName: username }),
    });
    if (!response.ok && response.status !== 409) {
      setError(`Register failed (${response.status})`);
      return;
    }
    await auth.login({ username, password });
    await navigate({ to: "/documents" });
  }

  return (
    <main className="shell">
      <h1>{t(locale, "auth.login")}</h1>
      <form onSubmit={(event) => void onSubmit(event)}>
        <FormField label={t(locale, "auth.username")}>
          <input
            aria-label={t(locale, "auth.username")}
            autoComplete="username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </FormField>
        <FormField label={t(locale, "auth.password")}>
          <input
            aria-label={t(locale, "auth.password")}
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </FormField>
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t(locale, "auth.login")}</button>
        <button type="button" onClick={() => void onRegister()}>
          {t(locale, "auth.register")}
        </button>
      </form>
    </main>
  );
}
