import type { HawlDeclaration, HawlRule, Issue } from '../types/index.js';

export type HawlOutcome =
  { state: 'complete' } | { state: 'not_complete' } | { state: 'blocked'; issue: Issue };

/**
 * Evaluates hawl under the methodology's rule.
 *
 * Only user attestation is implemented: the engine records the user's declaration and
 * does not compute elapsed time. TODO(hawl): calendar-based tracking (lunar vs solar year,
 * handling of wealth dipping below nisab mid-year) needs a reviewed specification in
 * Zakath-Methodologies before it can be implemented.
 */
export function evaluateHawl(
  rule: HawlRule,
  declaration: HawlDeclaration | undefined,
): HawlOutcome {
  if (rule.mode === 'unresolved') {
    return {
      state: 'blocked',
      issue: {
        code: 'HAWL_UNRESOLVED',
        severity: 'error',
        path: 'methodology.hawl',
        message: rule.note,
      },
    };
  }
  if (declaration?.userAttestsComplete === undefined) {
    return {
      state: 'blocked',
      issue: {
        code: 'HAWL_NOT_DECLARED',
        severity: 'error',
        path: 'hawl.userAttestsComplete',
        message: 'The methodology requires the user to state whether a full hawl has passed.',
      },
    };
  }
  return declaration.userAttestsComplete ? { state: 'complete' } : { state: 'not_complete' };
}
