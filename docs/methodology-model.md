# Methodology model

A `MethodologyConfig` is the machine-readable form of a specification published in [Zakath-Methodologies](https://github.com/Zakath-Online/Zakath-Methodologies). The engine is only as correct as the methodology it is given.

## Fields

| Field                | Meaning                                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                 | Stable identifier assigned in Zakath-Methodologies (e.g. `ZO-M-0001`)                                                                   |
| `version`            | Semantic version; any change in values means a new version                                                                              |
| `status`             | `proposed`, `under_review`, `approved` or `deprecated`                                                                                  |
| `specificationRef`   | Link to the specification document                                                                                                      |
| `rate`               | Decimal in `(0, 1]`. Never assumed by the engine                                                                                        |
| `assetTreatment`     | One entry for **every** asset category                                                                                                  |
| `liabilityTreatment` | One entry for **every** liability category                                                                                              |
| `nisab`              | `basis` (`gold`, `silver`, `lower_of_gold_and_silver` or `unresolved`), the grams for each metal used, and `comparison` (`gte` or `gt`) |
| `hawl`               | `user_attestation` or `unresolved`                                                                                                      |

Every treatment can be `unresolved` with a note. That lets a methodology be encoded progressively: calculations that touch an unresolved area are blocked, while the others still work.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> proposed
  proposed --> under_review
  under_review --> approved
  under_review --> proposed: changes requested
  approved --> deprecated
```

The status in a config must match the status recorded in Zakath-Methodologies. Only `approved` methodologies produce `authoritative: true` results.

## Registering a methodology

1. The specification is approved under the Zakath-Methodologies [review process](https://github.com/Zakath-Online/Zakath-Methodologies/blob/main/governance/review-process.md).
2. A PR adds the config to `src/methodologies/registry.ts`, links the approved specification, and adds methodology tests under `tests/methodology/` that encode the worked examples from the specification.
3. The test asserting an empty registry is removed in the same PR, on purpose.
4. `ENGINE_VERSION` is bumped and the change is recorded in `CHANGELOG.md`.

## What the engine will not do

- Choose between scholarly opinions.
- Treat unspecified categories as included or deductible.
- Hardcode a rate, nisab weight or metal purity.
