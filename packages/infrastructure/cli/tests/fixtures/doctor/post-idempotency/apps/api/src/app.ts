export function register(app: { post: (path: string, handler: () => void) => void }) {
  app.post("/documents", async () => {
    return { ok: true };
  });
}
