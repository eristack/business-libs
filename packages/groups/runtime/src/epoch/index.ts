export { createEpoch } from "./core/create-epoch.js";
export { compareEpochs } from "./core/compare.js";
export {
  conditionalGet,
  MASTER_CACHE_HEADERS,
} from "./core/conditional-get.js";
export type {
  ConditionalGetHeaders,
  ConditionalGetInput,
  ConditionalGetResult,
} from "./core/conditional-get.js";
export {
  logEpochCachePolicy,
  withEpochStaleLogging,
  type EpochLogLevel,
  type EpochLogSink,
  type EpochStaleLogOptions,
} from "./core/stale-log.js";
export {
  EpochError,
  InvalidEpochInputError,
  StaleEpochError,
} from "./core/errors.js";
export type {
  BumpEpochInput,
  CachePolicy,
  CachePolicyResult,
  Epoch,
  EpochConfig,
  EpochCounter,
  EpochScope,
  EpochStore,
  EpochValue,
} from "./core/types.js";
