import { bootAppDatabase } from "@{{project.name}}/db";
import { createApp } from "./app.js";
import { requireEnv } from "./errors.js";

export async function bootApi() {
  requireEnv("JWT_ACCESS_SECRET");
  const boot = await bootAppDatabase();
  const app = await createApp({ boot });
  return { app, location: boot.location };
}
