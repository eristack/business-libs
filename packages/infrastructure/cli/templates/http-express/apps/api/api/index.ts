import { createVercelExpressHandler } from "@eristack/runtime/vercel-adapters";
import { bootApi } from "../src/boot.js";

const { app } = await bootApi();

export default createVercelExpressHandler(app);
