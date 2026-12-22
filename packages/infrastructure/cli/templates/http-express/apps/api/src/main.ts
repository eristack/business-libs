import { bootAppDatabase } from "@{{project.name}}/db";
import { createApp } from "./app.js";
import { requireEnv } from "./errors.js";

requireEnv("JWT_ACCESS_SECRET");

const boot = await bootAppDatabase();
const app = await createApp({ boot });
const port = Number(process.env.PORT ?? 3001);

app.listen(port, () => {
  process.stderr.write(`api listening on ${port} (${boot.location})\n`);
});
