import { Decimal } from 'decimal.js';
import type { DecimalString, RoundingMode } from '../types/index.js';

/**
 * Isolated Decimal constructor so engine settings never leak into, or are affected by,
 * other users of decimal.js. 40 significant digits is far beyond any monetary need.
 */
export const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_EVEN });
export type Dec = InstanceType<typeof D>;

const DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;

export function isDecimalString(value: unknown): value is DecimalString {
  return typeof value === 'string' && DECIMAL_PATTERN.test(value);
}

/** Parses a strict decimal string. Throws on numbers, exponents, NaN or empty input. */
export function toDecimal(value: DecimalString): Dec {
  if (!isDecimalString(value)) {
    throw new TypeError(`Not a plain decimal string: ${JSON.stringify(value)}`);
  }
  return new D(value);
}

const ROUNDING: Record<RoundingMode, Decimal.Rounding> = {
  half_up: Decimal.ROUND_HALF_UP,
  half_even: Decimal.ROUND_HALF_EVEN,
  down: Decimal.ROUND_DOWN,
  up: Decimal.ROUND_UP,
};

export function roundTo(value: Dec, scale: number, mode: RoundingMode): DecimalString {
  return value.toDecimalPlaces(scale, ROUNDING[mode]).toFixed(scale);
}

/** Full-precision string without exponent notation. */
export function toPlain(value: Dec): DecimalString {
  return value.toFixed();
}

export function sum(values: readonly Dec[]): Dec {
  return values.reduce<Dec>((acc, v) => acc.plus(v), new D(0));
}
