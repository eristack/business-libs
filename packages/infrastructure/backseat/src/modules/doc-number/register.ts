import { normalizeBasePath } from "@eristack/runtime/store/adapters";
import type { Backseat } from "../../core/types.js";
import { createRestActions, type RestDocNumberConfig } from "@eristack/business/doc-number/rest";
import { registerDocNumberRestRoutes } from "./doc-number-routes.js";

export type RegisterDocNumberBackseatOptions = RestDocNumberConfig & {
  basePath?: string;
  paths?: {
    formats?: string;
    activeFormat?: string;
    formatById?: string;
    preview?: string;
  };
};

/** @deprecated Moves to @eristack/backseat/modules/doc-number with the group migration (old path stays until then). */
export function registerDocNumberBackseat(
  api: Backseat,
  options: RegisterDocNumberBackseatOptions,
): void {
  const actions = createRestActions(options);
  const base = normalizeBasePath(options.basePath ?? "/doc-number");
  const paths = {
    formats: options.paths?.formats ?? "/formats",
    activeFormat: options.paths?.activeFormat ?? "/formats/active",
    formatById: options.paths?.formatById ?? "/formats/:id",
    preview: options.paths?.preview ?? "/preview",
  };

  registerDocNumberRestRoutes(api, base, paths, actions);
}

export { createBackseatFormatStore } from "./format-store.js";
export { createBackseatSequenceStore } from "./sequence-store.js";
export { DOC_NUMBER_COLLECTIONS, sequenceDocId } from "./collections.js";