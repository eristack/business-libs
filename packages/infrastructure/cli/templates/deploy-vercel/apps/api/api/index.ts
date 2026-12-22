import { createVercelExpressHandler } from "@eristack/runtime/vercel-adapters";
import { bootAppDatabase } from "@{{project.name}}/db";
import { createApp } from "../src/app.js";
import { requireEnv } from "../src/errors.js";

requireEnv("JWT_ACCESS_SECRET");

const boot = await bootAppDatabase();
const app = await createApp({ boot });

export default createVercelExpressHandler(app);
