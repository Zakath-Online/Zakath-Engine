import type { BreakdownLine, DecimalString } from '../types/index.js';
import { D, toDecimal, toPlain } from '../utils/decimal.js';

export interface CategorySummary {
  kind: BreakdownLine['kind'];
  category: BreakdownLine['category'];
  entries: number;
  /** Sum of converted values in the base currency; absent if any entry failed conversion. */
  converted?: DecimalString;
  /** Sum of contributions/deductions; absent if any entry has no applied treatment. */
  contribution?: DecimalString;
}

/**
 * Groups breakdown lines by kind and category, in first-seen order. Presentation layers
 * should use this instead of re-adding amounts themselves.
 */
export function summariseBreakdown(lines: readonly BreakdownLine[]): CategorySummary[] {
  const groups = new Map<string, BreakdownLine[]>();
  for (const line of lines) {
    const key = `${line.kind}:${line.category}`;
    const group = groups.get(key);
    if (group) group.push(line);
    else groups.set(key, [line]);
  }

  return [...groups.values()].map((group) => {
    const first = group[0] as BreakdownLine;
    const summary: CategorySummary = {
      kind: first.kind,
      category: first.category,
      entries: group.length,
    };
    if (group.every((l) => l.converted !== undefined)) {
      summary.converted = toPlain(
        group.reduce((acc, l) => acc.plus(toDecimal(l.converted ?? '0')), new D(0)),
      );
    }
    if (group.every((l) => l.contribution !== undefined)) {
      summary.contribution = toPlain(
        group.reduce((acc, l) => acc.plus(toDecimal(l.contribution ?? '0')), new D(0)),
      );
    }
    return summary;
  });
}
