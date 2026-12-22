/**
 * Column naming for `instant()` / `wall()` — must match
 * `@eristack/primitives/timestamp` `resolveInstantColumnNames` /
 * `resolveWallColumnNames` (schema stays dependency-free, so the algorithm is
 * duplicated here rather than imported).
 */

export type TimestampColumnNaming = {
  instantSuffix: string;
  wallLocalSuffix: string;
  timezoneSuffix: string;
  sharedTimezoneColumn: string;
};

/** Same options as primitives `InstantFieldOptions` / `TimestampAdapterOptions`. */
export type InstantFieldOptions = {
  naming?: Partial<TimestampColumnNaming>;
  /** Separate timezone column property when not paired on same binding */
  timezoneColumn?: string;
};

export type WallFieldOptions = InstantFieldOptions;

export type ResolvedInstantColumnNames = {
  logicalName: string;
  instantSql: string;
  timezoneSql: string;
  instantProperty: string;
  timezoneProperty: string;
};

export type ResolvedWallColumnNames = {
  logicalName: string;
  localSql: string;
  timezoneSql: string;
  localProperty: string;
  timezoneProperty: string;
};

export const DEFAULT_TIMESTAMP_COLUMN_NAMING: TimestampColumnNaming = {
  instantSuffix: "_at",
  wallLocalSuffix: "_local",
  timezoneSuffix: "_timezone",
  sharedTimezoneColumn: "timezone",
};

function toSnake(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/-/g, "_")
    .toLowerCase();
}

function toCamel(value: string): string {
  return value.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

function mergeNaming(partial?: Partial<TimestampColumnNaming>): TimestampColumnNaming {
  return { ...DEFAULT_TIMESTAMP_COLUMN_NAMING, ...partial };
}

function logicalBase(logicalName: string): string {
  return toSnake(logicalName);
}

export function resolveInstantColumnNames(
  logicalName: string,
  options?: InstantFieldOptions,
): ResolvedInstantColumnNames {
  const naming = mergeNaming(options?.naming);
  const base = logicalBase(logicalName);
  const instantSql = `${base}${naming.instantSuffix}`;
  const timezoneSql =
    options?.timezoneColumn != null
      ? toSnake(options.timezoneColumn)
      : `${base}${naming.timezoneSuffix}`;
  return {
    logicalName,
    instantSql,
    timezoneSql,
    instantProperty: toCamel(instantSql),
    timezoneProperty: toCamel(timezoneSql),
  };
}

export function resolveWallColumnNames(
  logicalName: string,
  options?: InstantFieldOptions,
): ResolvedWallColumnNames {
  const naming = mergeNaming(options?.naming);
  const base = logicalBase(logicalName);
  const localSql = `${base}${naming.wallLocalSuffix}`;
  const timezoneSql =
    options?.timezoneColumn != null
      ? toSnake(options.timezoneColumn)
      : `${base}${naming.timezoneSuffix}`;
  return {
    logicalName,
    localSql,
    timezoneSql,
    localProperty: toCamel(localSql),
    timezoneProperty: toCamel(timezoneSql),
  };
}
