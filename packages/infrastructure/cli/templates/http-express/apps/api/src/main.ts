import { bootApi } from "./boot.js";

const { app, location } = await bootApi();
const port = Number(process.env.PORT ?? 3001);

app.listen(port, () => {
  process.stderr.write(`api listening on ${port} (${location})\n`);
});
