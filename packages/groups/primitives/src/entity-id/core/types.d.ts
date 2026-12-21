/** Canonical lowercase UUID string with hyphens (RFC 9562 UUID v7). */
export type EntityId = string & {
    readonly __brand: unique symbol;
};
export declare const ENTITY_ID_VERSION: 7;
export declare const MAX_ENTITY_ID_UNIX_MS = 281474976710655;
//# sourceMappingURL=types.d.ts.map