# Contributing to Zakath-Engine

Thank you for helping. Please read the [organisation contribution guide](https://github.com/Zakath-Online/.github/blob/main/CONTRIBUTING.md) and [Code of Conduct](https://github.com/Zakath-Online/.github/blob/main/CODE_OF_CONDUCT.md) first.

## Two kinds of change

| Change                                                                               | Where it starts                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mechanics: types, validation, valuation, rounding, performance, developer experience | An issue or PR here                                                                                                                                                                                        |
| Religious treatment: rate, asset inclusion, deductibility, nisab, hawl               | A [methodology proposal](https://github.com/Zakath-Online/Zakath-Methodologies/blob/main/templates/methodology-proposal.md) in Zakath-Methodologies. Code follows only after the specification is reviewed |

PRs that encode a ruling without a reviewed specification will be closed with a pointer to the proposal process. This is not a judgement on the ruling; it is how we keep the engine trustworthy.

## Workflow

1. Open or pick an issue, and comment that you are working on it.
2. Branch from `main`: `feature/…`, `fix/…`, `docs/…`, `refactor/…` or `test/…`.
3. Run `pnpm check` locally. It runs exactly what CI runs.
4. Open a PR using the template and link the issue.

## Engineering rules

- **Money is a decimal string.** Never use `number` for amounts. Use `toDecimal()`; `parseFloat` is lint-banned.
- **Fail closed.** Missing or unresolved data becomes an `Issue`, never a default value.
- **Deterministic.** No `Date.now()`, randomness, network or locale formatting in `src/`.
- **No framework or platform APIs** in `src/`. The engine must run in Node and browsers.
- **Tests for everything.** New behaviour needs unit tests. Cross-module behaviour needs integration tests. Use the synthetic fixture methodology, and never real-looking rulings, in tests.
- **Version bumps.** Any change that can alter a result bumps `ENGINE_VERSION` and is recorded in `CHANGELOG.md`.
- Mark work that needs a scholarly decision with `TODO(<area>):` and a link to the open question.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `ci:`.
