import type { MethodologyConfig } from '../types/index.js';

/**
 * Methodologies shipped with the engine.
 *
 * Intentionally empty. A methodology is added here only after its specification has been
 * published in zakath-methodologies and has passed the review process described there.
 * See docs/methodology-model.md.
 */
export const REGISTERED_METHODOLOGIES: readonly MethodologyConfig[] = [];

export function findMethodology(id: string, version?: string): MethodologyConfig | undefined {
  return REGISTERED_METHODOLOGIES.find(
    (m) => m.id === id && (version === undefined || m.version === version),
  );
}
