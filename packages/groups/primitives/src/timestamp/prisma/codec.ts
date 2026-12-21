import type { ZonedInstant } from "../core/instant/zoned-instant.js";
import type { WallClock } from "../core/wall/wall-clock.js";
import type { TimestampAdapterOptions } from "../drizzle/types.js";
import {
  packInstant,
  packTimeZoneId,
  packWall,
  unpackInstant,
  unpackTimeZoneId,
  unpackWall,
} from "../drizzle/pack.js";

export function toPrismaInstant(
  logicalName: string,
  ts: ZonedInstant,
  options?: TimestampAdapterOptions,
): Record<string, string> {
  return packInstant(logicalName, ts, options);
}

export function fromPrismaInstant(
  logicalName: string,
  row: Record<string, unknown>,
  options?: TimestampAdapterOptions,
): ZonedInstant | null {
  return unpackInstant(logicalName, row, options);
}

export function toPrismaWall(
  logicalName: string,
  ts: WallClock,
  options?: TimestampAdapterOptions,
): Record<string, string> {
  return packWall(logicalName, ts, options);
}

export function fromPrismaWall(
  logicalName: string,
  row: Record<string, unknown>,
  options?: TimestampAdapterOptions,
): WallClock | null {
  return unpackWall(logicalName, row, options);
}

export function toPrismaTimeZoneId(
  zone: string,
  options?: TimestampAdapterOptions & { logicalName?: string },
): Record<string, string> {
  return packTimeZoneId(zone, options);
}

export function fromPrismaTimeZoneId(
  row: Record<string, unknown>,
  options?: TimestampAdapterOptions & { logicalName?: string },
): string | null {
  return unpackTimeZoneId(row, options);
}