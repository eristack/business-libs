import { createVercelExpressHandler } from "@eristack/runtime/vercel-adapters";
import { createNestApp } from "../src/app.js";
import { requireEnv } from "../src/env.js";

requireEnv("JWT_ACCESS_SECRET");

const nest = await createNestApp();
await nest.init();

export default createVercelExpressHandler(nest.getHttpAdapter().getInstance());
