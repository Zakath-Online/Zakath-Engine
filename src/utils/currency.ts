import type { CurrencyCode } from '../types/index.js';

/**
 * ISO 4217 minor units for commonly used currencies. Callers can supply others via
 * `CalculationOptions.currencyMinorUnits`; the engine never guesses.
 */
export const CURRENCY_MINOR_UNITS: Readonly<Record<CurrencyCode, number>> = {
  AED: 2,
  AUD: 2,
  BDT: 2,
  BHD: 3,
  CAD: 2,
  EGP: 2,
  EUR: 2,
  GBP: 2,
  IDR: 2,
  INR: 2,
  JOD: 3,
  JPY: 0,
  KWD: 3,
  LKR: 2,
  MYR: 2,
  NGN: 2,
  OMR: 3,
  PKR: 2,
  QAR: 2,
  SAR: 2,
  SGD: 2,
  TRY: 2,
  USD: 2,
  ZAR: 2,
};

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && CURRENCY_PATTERN.test(value);
}

export function minorUnitsFor(
  currency: CurrencyCode,
  overrides: Readonly<Record<CurrencyCode, number>> = {},
): number | undefined {
  return overrides[currency] ?? CURRENCY_MINOR_UNITS[currency];
}
