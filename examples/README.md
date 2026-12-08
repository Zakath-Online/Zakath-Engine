# Examples

Runnable scenarios that show how the engine behaves. Every example uses the **illustrative methodology** in [shared/illustrative.mjs](shared/illustrative.mjs). Its values are arbitrary and are not religious rulings.

| Example                                          | Demonstrates                                               | Expected status     |
| ------------------------------------------------ | ---------------------------------------------------------- | ------------------- |
| [basic-calculation.mjs](basic-calculation.mjs)   | Multi-currency assets, a deductible debt, nisab met        | `computed`          |
| [below-nisab.mjs](below-nisab.mjs)               | Net wealth under the nisab threshold                       | `below_nisab`       |
| [hawl-not-complete.mjs](hawl-not-complete.mjs)   | The user has not attested a full hawl                      | `hawl_not_complete` |
| [blocked-unresolved.mjs](blocked-unresolved.mjs) | An asset in a category the methodology has not resolved    | `blocked`           |
| [stale-valuation.mjs](stale-valuation.mjs)       | A gold price older than the allowed age                    | `blocked`           |
| [weight-based-gold.mjs](weight-based-gold.mjs)   | Gold entered by weight, priced in another currency         | `computed`          |
| [security-holding.mjs](security-holding.mjs)     | Fund units valued by quantity; shares treatment unresolved | `blocked`           |

Every result is `authoritative: false`, because the illustrative methodology is not approved.

## Running

```bash
pnpm examples                              # build, then run every example
pnpm build && node examples/below-nisab.mjs  # run one example
```
