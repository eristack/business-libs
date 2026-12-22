import type { Layer } from "../../core/types.js";
import { fixtureReadmeLayer } from "./base.js";
import { fixturePackageLayer } from "./package-json.js";

export { fixtureReadmeLayer } from "./base.js";
export { fixturePackageLayer } from "./package-json.js";

/** Run-1 stand-in until templates/ ships in run 2. */
export function fixtureLayers(): Layer[] {
  return [fixtureReadmeLayer, fixturePackageLayer];
}
