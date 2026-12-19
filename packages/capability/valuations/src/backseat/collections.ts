/** @deprecated Removed with the group migration; no replacement (Backseat is a frozen dev tool). */
export const VALUATIONS_COLLECTIONS = {
  layers: "valuations.layers",
} as const;

/** @deprecated Removed with the group migration; no replacement (Backseat is a frozen dev tool). */
export function layerDocId(productId: string, lotId: string | undefined, currency: string): string {
  return `${productId}:${lotId ?? "_"}:${currency}`;
}
