import { createNestApp } from "./app.js";

const app = await createNestApp();
const port = Number(process.env.PORT ?? 3001);
await app.listen(port);
process.stderr.write(`api listening on ${port}\n`);
