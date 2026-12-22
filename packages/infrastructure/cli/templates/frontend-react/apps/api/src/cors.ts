type CorsApp = {
  enableCors?: (options: { origin: boolean; credentials: boolean }) => void;
  use?: (
    handler: (
      req: { method?: string; headers: { origin?: string } },
      res: {
        setHeader: (name: string, value: string) => void;
        status: (code: number) => { end: () => void };
      },
      next: () => void,
    ) => void,
  ) => void;
};

/** Browser apps on another origin (Vite preview) call the unchanged API contract. */
export function applyBrowserCors(app: CorsApp): void {
  if (typeof app.enableCors === "function") {
    app.enableCors({ origin: true, credentials: true });
    return;
  }
  app.use?.((req, res, next) => {
    const origin = req.headers.origin ?? "*";
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "authorization, content-type, idempotency-key",
    );
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });
}
