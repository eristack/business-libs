export function lineTotal(amount: string, quantity: string): number {
  return Number(amount) * parseFloat(quantity);
}

export const sample = { amount: 12.5, quantity: 2 };

export function withTax(input: { totalAmount: string }): number {
  return Number(input.totalAmount) * 1.1;
}
