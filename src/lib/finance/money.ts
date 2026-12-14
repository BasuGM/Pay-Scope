export const MAX_PAISE = 100_00_00_000 * 100;

export function isPaise(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= MAX_PAISE;
}

export function moneyError(value: number, label: string): string | null {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    return `${label} must be a finite amount in paise.`;
  }
  if (value < 0) return `${label} cannot be negative.`;
  if (value > MAX_PAISE) return `${label} is above ₹100 crore.`;
  return null;
}

export function divRound(amount: number, parts: number): number {
  return Math.round(amount / parts);
}
