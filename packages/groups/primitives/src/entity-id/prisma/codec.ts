import type { EntityId } from "../core/types.js";
import {
  generateEntityId,
  isValidEntityId,
  parseEntityId,
} from "../core/entity-id.js";

export function toPrismaEntityId(id: EntityId): string {
  return id;
}

export function fromPrismaEntityId(value: string): EntityId {
  return parseEntityId(value);
}

export function validatePrismaEntityId(value: string): boolean {
  return isValidEntityId(value);
}

export { generateEntityId as generatePrismaEntityId };