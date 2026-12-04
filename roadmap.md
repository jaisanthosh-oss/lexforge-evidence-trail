# LexForge upgrade
- [ ] Remove frame-dependent analysis stalls and test the full dashboard success/error flow without changing legal evidence or design.
- [x] Repair analysis execution, loading/errors and stale snapshots; run regression tests and verify the button flow.
- [x] Build a typed, deterministic rules engine with exception checks and traceable evidence.
- [x] Build an editable LexForge analysis workspace and honest citation indicators.
- [x] Test changing specifications, jurisdictions, alternatives, and exceptions; verify the live page.
- [ ] Preserve the original interface when supplied (blocked: this project has no existing LexForge interface).

Verification: 13 tests passed. Desktop/mobile interaction checks passed for edited input, jurisdiction changes, erasure exception checks, audit-trail preservation, scenario labelling, evidence counts and JSON export. No browser page errors or mobile horizontal overflow. Automatic compilation reports build OK; no standalone production build or TypeScript command was run because the project harness performs those checks.

Analysis-button verification: all 18 available tests passed, including five new execution-state regressions covering complete result replacement, successful snapshots, specification/jurisdiction staleness, progress, duplicate prevention, in-flight edits, failure/retry and deterministic reruns. Live browser checks confirmed loading, changed findings, matched rules/phrases, exceptions, responses and stale-warning clearing with no page errors. Latest automatic build reports build OK. A standalone production build was not run because platform instructions prohibit manual builds.
