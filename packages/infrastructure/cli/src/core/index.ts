export {
  answersFromBlueprint,
  formatAddDiff,
  mergeCapability,
  planAddOverlay,
  rawAnswersFromResolved,
  readBlueprintAnswers,
} from "./add.js";
export type { CapabilityMerge, PlanAddResult } from "./add.js";
export {
  answersFromPreset,
  normalizeAnswers,
  parseAnswersJson,
} from "./answers.js";
export type { NormalizeOptions } from "./answers.js";
export { parseBlueprint, renderBlueprint, toBlueprint } from "./blueprint.js";
export { compose, composeWithOrigins, fileList, serializeTree } from "./compose.js";
export type { ComposeInput, ComposeResult, FileOrigin, InsertedLines } from "./compose.js";
export {
  DOCTOR_CHECKS,
  doctorExitCode,
  renderDoctorText,
  runDoctor,
} from "./doctor.js";
export type {
  DoctorCatalog,
  DoctorCheckId,
  DoctorFinding,
  DoctorInput,
  DoctorReport,
  DoctorSeverity,
} from "./doctor.js";
export { explainId, renderExplainText } from "./explain.js";
export type { ExplainKind, ExplainResult } from "./explain.js";
export {
  CLI_ERROR_CODES,
  CliError,
  errorEnvelope,
  isCliError,
} from "./errors.js";
export type { CliErrorCode, CliErrorEnvelope } from "./errors.js";
export {
  applyHashHeader,
  contentHash,
  ensureTrailingNewline,
  sha256Hex,
  shouldSkipHashHeader,
  stableStringify,
  stripHashHeader,
} from "./hash.js";
export { buildLayer, parseLayerManifest } from "./layers.js";
export type { LayerManifest, LayerSource, VersionCatalog } from "./layers.js";
export { applyMarkerPatch, applyMarkerPatches } from "./markers.js";
export type { MarkerPatch } from "./markers.js";
export { promptAnswers } from "./prompt.js";
export type { PromptInput, PromptStreams } from "./prompt.js";
export { buildQuestions, renderQuestionsJson } from "./questions.js";
export type { QuestionsPayload } from "./questions.js";
export { layersForAnswers, resolveAnswers, resolveOrThrow } from "./resolve.js";
export { asDecisions, asStandards } from "./schema.js";
export type {
  Blueprint,
  DecisionsDoc,
  FileTree,
  Layer,
  PlanResult,
  ResolvedAnswers,
  ResolveResult,
  StandardsDoc,
} from "./types.js";
export {
  BLUEPRINT_VERSION,
  LAYER_ORDER,
  NOT_OFFERED,
} from "./types.js";
