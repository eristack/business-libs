import { describe, expect, it } from "vitest";
import {
  formatDecimalDisplay,
  normalizeCurrencyAmountInput,
  normalizeDecimalSeparators,
  sanitizeNonNegativeDecimalDraft,
} from "../../src/form-ui/index.js";

describe("normalizeDecimalSeparators", () => {
  it("maps id-ID grouping and wire form to the same canonical string", () => {
    expect(normalizeDecimalSeparators("1.234,5")).toBe("1234.5");
    expect(normalizeDecimalSeparators("1234.5")).toBe("1234.5");
  });

  it("maps en-US grouping to the canonical string", () => {
    expect(normalizeDecimalSeparators("1,234.5")).toBe("1234.5");
  });
});

describe("sanitizeNonNegativeDecimalDraft", () => {
  it("strips minus signs and non-decimal characters", () => {
    expect(sanitizeNonNegativeDecimalDraft("-12.3a")).toBe("12.3");
    expect(sanitizeNonNegativeDecimalDraft("1.234,5")).toBe("1.234,5");
  });
});

describe("formatDecimalDisplay", () => {
  it("formats with id-ID and en-US separators", () => {
    expect(formatDecimalDisplay("1234.5", { locale: "id-ID" })).toBe("1.234,5");
    expect(formatDecimalDisplay("1234.5", { locale: "en-US" })).toBe("1,234.5");
  });

  it("keeps every digit of huge values", () => {
    const huge = "9007199254740993.1234";
    expect(formatDecimalDisplay(huge, { locale: "en-US", maxFractionDigits: 4 })).toBe(
      "9,007,199,254,740,993.1234",
    );
    expect(formatDecimalDisplay(huge, { locale: "id-ID", maxFractionDigits: 4 })).toBe(
      "9.007.199.254.740.993,1234",
    );
  });
});

describe("normalizeCurrencyAmountInput", () => {
  it("clamps below min and accepts locale drafts", () => {
    expect(normalizeCurrencyAmountInput("-12.50", "USD")).toBe("12.5");
    expect(normalizeCurrencyAmountInput("1.00", "USD", { min: "5" })).toBe("5");
    expect(normalizeCurrencyAmountInput("1.234,5", "USD")).toBe("1234.5");
    expect(normalizeCurrencyAmountInput("1,234.5", "USD")).toBe("1234.5");
  });
});
