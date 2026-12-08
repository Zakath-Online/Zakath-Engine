import { describe, expect, it } from 'vitest';
import { isDecimalString, roundTo, sum, toDecimal, toPlain } from '../../src/utils/decimal.js';

describe('toDecimal', () => {
  it.each(['0', '12', '-3.5', '1000000.0001'])('accepts %s', (v) => {
    expect(toPlain(toDecimal(v))).toBe(toPlain(toDecimal(v)));
    expect(isDecimalString(v)).toBe(true);
  });

  it.each(['', '1e3', 'NaN', 'Infinity', '1,000', ' 1', '.5', '5.'])('rejects %j', (v) => {
    expect(() => toDecimal(v)).toThrow(TypeError);
  });

  it('avoids binary floating-point error', () => {
    expect(toPlain(toDecimal('0.1').plus(toDecimal('0.2')))).toBe('0.3');
  });
});

describe('roundTo', () => {
  const v = toDecimal('100.005');
  it('rounds half up', () => {
    expect(roundTo(v, 2, 'half_up')).toBe('100.01');
  });
  it('rounds half even', () => {
    expect(roundTo(v, 2, 'half_even')).toBe('100.00');
  });
  it('rounds down', () => {
    expect(roundTo(toDecimal('1.999'), 2, 'down')).toBe('1.99');
  });
  it('rounds up', () => {
    expect(roundTo(toDecimal('1.001'), 2, 'up')).toBe('1.01');
  });
  it('pads to scale', () => {
    expect(roundTo(toDecimal('7'), 3, 'half_up')).toBe('7.000');
  });
});

describe('sum', () => {
  it('returns zero for no values', () => {
    expect(toPlain(sum([]))).toBe('0');
  });
  it('adds exactly', () => {
    expect(toPlain(sum(['0.1', '0.2', '0.3'].map(toDecimal)))).toBe('0.6');
  });
});
