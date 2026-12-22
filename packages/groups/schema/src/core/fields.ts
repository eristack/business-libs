import type {
  FieldBuilder,
  FieldDefaultValue,
  FieldKind,
  MutableFieldState,
  ReferenceOptions,
  ReferenceTarget,
  TimestampMode,
} from "./types.js";

function cloneState(state: MutableFieldState): MutableFieldState {
  return { ...state };
}

function makeBuilder<K extends FieldKind, N extends boolean, M extends TimestampMode | undefined, J>(
  state: MutableFieldState,
  kind: K,
  nullable: N,
  mode: M,
  json: J,
): FieldBuilder<K, N, M, J> {
  const builder = {
    _kind: kind,
    _nullable: nullable,
    _mode: mode,
    _json: json,
    _state: state,
    nullable() {
      const next = cloneState(state);
      next.nullable = true;
      return makeBuilder(next, kind, true as const, mode, json);
    },
    default(value: FieldDefaultValue) {
      const next = cloneState(state);
      next.default = value;
      return makeBuilder(next, kind, nullable, mode, json);
    },
    unique() {
      const next = cloneState(state);
      next.unique = true;
      return makeBuilder(next, kind, nullable, mode, json);
    },
    primaryKey() {
      const next = cloneState(state);
      next.primaryKey = true;
      return makeBuilder(next, kind, nullable, mode, json);
    },
    column(sqlName: string) {
      const next = cloneState(state);
      next.sqlName = sqlName;
      return makeBuilder(next, kind, nullable, mode, json);
    },
    references(target: ReferenceTarget, options: ReferenceOptions = {}) {
      const next = cloneState(state);
      next.references = { target, ...options };
      return makeBuilder(next, kind, nullable, mode, json);
    },
    describe(description: string) {
      const next = cloneState(state);
      next.description = description;
      return makeBuilder(next, kind, nullable, mode, json);
    },
  };
  return builder as FieldBuilder<K, N, M, J>;
}

function baseField<K extends FieldKind>(kind: K): FieldBuilder<K, false, undefined, unknown> {
  return makeBuilder(
    { kind, nullable: false, unique: false, primaryKey: false },
    kind,
    false,
    undefined,
    undefined,
  );
}

/** App-generated entity id (UUID v7 string at the boundary). */
export function id(): FieldBuilder<"id", false, undefined, unknown> {
  return baseField("id");
}

export function text(options?: {
  maxLength?: number;
  varchar?: boolean;
}): FieldBuilder<"text", false, undefined, unknown> {
  const state: MutableFieldState = {
    kind: "text",
    nullable: false,
    unique: false,
    primaryKey: false,
    ...(options?.maxLength !== undefined ? { maxLength: options.maxLength } : {}),
    ...(options?.varchar === true ? { varchar: true } : {}),
  };
  return makeBuilder(state, "text", false, undefined, undefined);
}

/** Decimal amounts at the port boundary are strings (`mode: "string"` in Drizzle). */
export function decimal(options?: {
  precision?: number;
  scale?: number;
}): FieldBuilder<"decimal", false, undefined, unknown> {
  const state: MutableFieldState = {
    kind: "decimal",
    nullable: false,
    unique: false,
    primaryKey: false,
    ...(options?.precision !== undefined ? { precision: options.precision } : {}),
    ...(options?.scale !== undefined ? { scale: options.scale } : {}),
  };
  return makeBuilder(state, "decimal", false, undefined, undefined);
}

export function int(): FieldBuilder<"int", false, undefined, unknown> {
  return baseField("int");
}

/** Port type is `bigint` (stores may narrow where JS safe integers apply). */
export function bigint(): FieldBuilder<"bigint", false, undefined, unknown> {
  return baseField("bigint");
}

export function bool(): FieldBuilder<"bool", false, undefined, unknown> {
  return baseField("bool");
}

export function timestamp<M extends TimestampMode>(options: {
  mode: M;
  mysqlFsp?: 3;
}): FieldBuilder<"timestamp", false, M, unknown> {
  const state: MutableFieldState = {
    kind: "timestamp",
    nullable: false,
    unique: false,
    primaryKey: false,
    mode: options.mode,
    ...(options.mysqlFsp !== undefined ? { mysqlFsp: options.mysqlFsp } : {}),
  };
  return makeBuilder(state, "timestamp", false, options.mode, undefined);
}

export function json<T = unknown>(options?: {
  tsType?: string;
}): FieldBuilder<"json", false, undefined, T> {
  return makeBuilder(
    {
      kind: "json",
      nullable: false,
      unique: false,
      primaryKey: false,
      ...(options?.tsType !== undefined ? { tsType: options.tsType } : {}),
    },
    "json",
    false,
    undefined,
    undefined as T,
  );
}