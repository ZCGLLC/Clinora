import { formatPKR } from "@/lib/utils";

export function isFiniteNumber(value: number): boolean {
  return Number.isFinite(value);
}

export function readNumber(value: string, min: number, max: number): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0);
}

export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return null;
  }
  const result = numerator / denominator;
  return Number.isFinite(result) ? result : null;
}

export function roundUp(value: number): number | null {
  if (!Number.isFinite(value)) return null;
  return Math.ceil(value - 1e-9);
}

/** Presentation currency. Internal calculations keep full precision. */
export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return "Unavailable";
  const rounded = Math.round(amount);
  if (rounded < 0) return `Negative ${formatPKR(Math.abs(rounded))}`;
  return formatPKR(rounded);
}

export function formatQuantity(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "Unavailable";
  return new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number | null, digits = 1): string {
  if (value === null || !Number.isFinite(value)) return "Unavailable";
  return `${formatQuantity(value, digits)}%`;
}

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
