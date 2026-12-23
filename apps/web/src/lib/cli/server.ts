import "server-only";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { LAYER_ORDER } from "@eristack/cli";
import {
  loadCatalog,
  loadStandards,
  readLayerSource,
  templateLayerExists,
} from "@eristack/cli/node";
import type { CliSource } from "./app";
import type { CliRules } from "./picks";

// The bundler moves the CLI's code, so tell the CLI where its own files are.
const cli = pathToFileURL(
  path.resolve(process.cwd(), "../../packages/infrastructure/cli/dist/node/index.js"),
).href;

/** Questions, answers and standards. Small enough to send with the page. */
export function cliRules(): CliRules {
  const { decisions, standards } = loadStandards(cli);
  return { decisions: { ...decisions, examples: [] }, standards };
}

/** Every template. Large, so the browser fetches it after the page. */
export function cliSource(): CliSource {
  const ids = LAYER_ORDER.filter((id) => templateLayerExists(id, cli));
  return {
    catalog: loadCatalog(cli),
    layers: Object.fromEntries(ids.map((id) => [id, readLayerSource(id, cli)])),
  };
}
