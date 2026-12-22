export function register(app: { patch: (path: string, handler: () => void) => void }) {
  app.patch("/documents/:id", async () => {
    return { status: "published" };
  });
}
