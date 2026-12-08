import { describe, expect, it } from 'vitest';
import { REGISTERED_METHODOLOGIES, validateMethodology } from '../../src/index.js';
import { TEST_METHODOLOGY, withMethodology } from '../fixtures/test-methodology.js';

describe('validateMethodology', () => {
  it('accepts a structurally complete configuration', () => {
    expect(validateMethodology(TEST_METHODOLOGY)).toEqual([]);
  });

  it.each(['0', '1.5', 'abc'])('rejects rate %j', (rate) => {
    expect(validateMethodology(withMethodology({ rate }))[0]?.path).toBe('methodology.rate');
  });

  it('rejects proportions outside [0, 1]', () => {
    const m = withMethodology({
      assetTreatment: {
        ...TEST_METHODOLOGY.assetTreatment,
        receivables: { treatment: 'include', proportion: '1.2' },
      },
    });
    expect(validateMethodology(m)[0]?.path).toBe(
      'methodology.assetTreatment.receivables.proportion',
    );
  });

  it('requires grams for every metal the nisab basis uses', () => {
    const m = withMethodology({
      nisab: { basis: 'lower_of_gold_and_silver', goldGrams: '100', comparison: 'gte' },
    });
    expect(validateMethodology(m).map((i) => i.path)).toEqual(['methodology.nisab.silverGrams']);
  });

  it('requires semantic versions', () => {
    expect(validateMethodology(withMethodology({ version: 'v1' }))[0]?.path).toBe(
      'methodology.version',
    );
  });
});

describe('methodology registry', () => {
  it('ships no methodology until one has completed scholarly review', () => {
    // Remove this test deliberately when the first reviewed methodology is registered.
    expect(REGISTERED_METHODOLOGIES).toHaveLength(0);
  });
});
