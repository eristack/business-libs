export {
  createDocNumber,
  formatDocumentNumber,
  parseDocumentNumber,
  previewDocumentNumber,
} from "./core/create-doc-number.js";
export type {
  CreateDocNumberOptions,
  DocNumberApi,
} from "./core/create-doc-number.js";

export { formatDataGridSchema } from "./core/format-grid.js";

export {
  DocNumberError,
  FormatIdInvalidError,
  FormatNotFoundError,
  InvalidPatternError,
  MissingDependencyError,
  ParseMismatchError,
} from "./core/errors.js";

export { normalizeScope } from "./core/scope.js";
export { parsePattern, padSequence } from "./core/tokens.js";
export type { TokenNode } from "./core/tokens.js";
export { periodKeyFor, datePartsFor, datePartsUtc } from "./core/period.js";
export { maxSequenceByPeriod } from "./core/max-sequence.js";
export type { MaxSequenceParse } from "./core/max-sequence.js";

export type {
  AllocateNextInput,
  Clock,
  DocNumberResult,
  FormatDocumentNumberInput,
  FormatRecord,
  FormatStore,
  Incrementer,
  NextDocumentNumberInput,
  ParsedDocumentNumber,
  PeekNextInput,
  PreviewInput,
  RegisterFormatInput,
  ResetPeriod,
  SequenceStore,
  UpdateFormatInput,
} from "./core/types.js";
