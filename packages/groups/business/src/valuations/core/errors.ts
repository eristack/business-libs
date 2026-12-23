export class ValuationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ValuationError";
    this.code = code;
  }
}

export class ValuationLayerIdInvalidError extends ValuationError {
  constructor(message: string) {
    super("VALUATION_LAYER_ID_INVALID", message);
    this.name = "ValuationLayerIdInvalidError";
  }
}
