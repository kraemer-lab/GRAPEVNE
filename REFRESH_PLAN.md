# GRAPEVNE Refresh and Update Plan

> Companion to [`TECH_DEBT.md`](TECH_DEBT.md). Defect IDs (`TD-xxx`) refer to
> that register. The sequence is deliberately **safety before features** and
> **tests before refactors**.

## Goals

1. Make the existing application trustworthy: no data loss, no credential
   leakage, no false-green quality gates.
2. Restore a predictable release cadence with a version that matches the code.
3. Pay down the highest-leverage architectural debt (typed IPC, safe command
   execution, single source of truth for shared contracts).
4. Leave the repository easier to test, upgrade and hand over.

## Strategic context (2026-12-10)

- The maintainer reports **no active user base**. Compatibility is a product
  choice; a 1.0-style reset is viable if existing artifacts get a best-effort
  one-way importer.
- The external `grapevne` package is **dormant for planning** but is expected to
  be refreshed. The refresh must not depend on upstream releases; treat it as a
  vendored/optional dependency (`TD-070`).
- **Chosen direction: Node-first core reset** — move the application core
  (schema/build/validate/repo/Git) to TypeScript/Node; the desktop UI becomes one
  client. Python remains only as the Snakemake/conda execution runtime, invoked
  via the CLI; PyInstaller/pyrunner is removed (ADR-0007).
- **Schema/scene v2 is the only supported format.** v1 is import-only.
- **Module repositories may be redesigned** for v2; the old layout is not a
  permanent contract.

See [`MIGRATION_PATH.md`](MIGRATION_PATH.md) for the decision record, target
layouts and compatibility rules.

## Non-goals (for this refresh)

- A full rewrite of Snakemake, conda or the React UI framework.
- Moving workflow execution to the cloud.
- Replacing Snakemake in the maintenance stages.
- A UI redesign beyond fixing broken/confusing flows.

`grapevne`, the module-repository layout and the Python application footprint
are explicitly **in scope**: the migration may vendor/replace `grapevne`,
redesign repositories for v2, and replace the Python sidecar with a Node core.

## Sequencing principles

- **Stage 0 must complete first.** Do not build on a CI that silently skips lint.
- Each fix lands with a regression test; each refactor lands with a behavioural
  test.
- Dependency upgrades are isolated PRs, never mixed with behaviour changes.
- Keep the Python/TypeScript boundary stable until Stage 2 defines the contract;
  avoid a big-bang rewrite.
- Every change must be shippable on its own (the development fork's `main` stays releasable).

## Repository and CI policy

- **Active development happens on a separate development fork.** Feature
  branches, PRs, CI, post-build tests and release candidates run there.
- **Canonical upstream (`kraemer-lab/GRAPEVNE`) is read-only/frozen.** Do not
  push, open PRs, or merge upstream until the complete reset is accepted.
- Use the development fork's `main` as the single integration branch. Feature
  branches merge back into that `main`; nothing merges upstream.
- Upstream bot/security PRs are not merged during the reset; cherry-pick only
  what the reset needs.
- At cutover (Stage 5), sync upstream, resolve on a clean branch, run the full
  multi-OS suite, then open upstream PR(s) from the accepted state.

---

## Stage 0 — Trustworthy baseline (weeks 1–2)

**Objective:** Know what is green, make the checks real, and clean the tree.

### Tasks

- [ ] **S0.1** Record the baseline commands/results from `AGENTS.md` §4 in CI
  (or a `scripts/check.sh`) so contributors run the same set.
- [ ] **S0.2** Fix the Electron ESLint config (`TD-011`); require
  `eslint --max-warnings=0` for changed files and add a TS/TSX pre-commit hook.
- [ ] **S0.3** Fix `madge` invocation (`TD-012`) and fail when it processes zero
  files.
- [ ] **S0.4** Fix the Jest image-mock path (`TD-013`) and add a typecheck script
  with `strict` + `skipLibCheck` (`TD-014`).
- [ ] **S0.5** Remove tracked caches (`TD-035`), fix `build.sh` (`TD-036`) and
  shell shebangs (`TD-037`).
- [ ] **S0.6** Align versions and licences; add a version-consistency check
  (`TD-024`). Tag the current tree as the legacy baseline (`v0.4.2` or
  `legacy-pre-reset`); the reset release is `0.5.0`.
- [ ] **S0.7** Choose a canonical CONTRIBUTING document (`TD-049`) and link this
  review set from `README.md`.
- [ ] **S0.8** Make tests CWD-independent and quarantine network tests (`TD-048`).
- [ ] **S0.9** Add a minimal `CODEOWNERS` (or `MAINTAINERS.md`) and a PR template
  that asks for tests + `TECH_DEBT` updates.
- [ ] **S0.10** Add a dependency/security scan (e.g. `pip-audit`, `yarn npm
  audit`, Dependabot/Renovate) in report-only mode.
- [ ] **S0.11** Triage the upstream backlog: label/milestone issues, close or
  port stale PR #19 (`TD-069`), and split the bot PRs into cherry-pick/rebase/
  close (`TD-068`). Do not merge upstream PRs during the reset; cherry-pick
  needed security fixes into the development fork (`node-forge`, `js-yaml`,
  `axios`, `lodash`, `webpack`, `tar`/`tar-fs`).
- [ ] **S0.12** Decide whether the V1 Launch EPIC (#291) is still the milestone;
  if so, adopt its unchecked P0 items (#16, #103, #164, #308) as release
  blockers (TD-051–TD-054).
- [ ] **S0.13** Add golden-output fixtures for the current builder (flat,
  multi-port, hierarchical, remote, alerts) before any schema work.
- [x] **S0.14** Review/accept the detailed `MIGRATION_PATH.md` proposals and
  the [`rfc/`](rfc/README.md) drafts (schema, module repo, core/CLI, execution
  adapter, lockfile); recorded as accepted in the RFCs and
  [`adr/`](adr/README.md).
- [x] **S0.15** Decide the reset strategy and support matrix (`TD-071`):
  **Node-first reset; v2 only; module repositories may be redesigned; v1
  import-only; 0.5.0 pre-release; Snakemake v9 target/v8 fallback.**
  Recorded in `MIGRATION_PATH.md` §0/§2.1.
- [ ] **S0.16** Inventory the `grapevne` API surface actually used (`defs`,
  helper, runtime install) and choose vendor/fork/adapter (`TD-070`). Add a
  regression check that generated workflows do not install packages at runtime.
- [ ] **S0.17** Verify Actions/CI and post-build tests run on the development fork;
  configure required secrets (signing optional) and confirm the baseline jobs.
- [ ] **S0.18** Tag `c5ba14b` as `legacy-pre-reset` (or equivalent) and record
  it in the migration plan before merging any reset work.

### Exit criteria

- `./build.sh`, Python suites, `yarn lint`, `yarn test`, `yarn build` and
  `yarn madge` all run and fail meaningfully.
- A clean checkout stays clean after `yarn install` and a build.
- Versions and licences are consistent; the release tag policy is documented.
- The direction/support policy (`TD-071`) and `grapevne` strategy (`TD-070`) are
  recorded, and generated workflows no longer install packages at runtime.
- CI/post-build tests run on the development fork; `legacy-pre-reset` is tagged.

**Effort:** ~3–5 engineer-days. **Risk:** Low (tooling only), except the version
decision.

---

## Stage 1 — Correctness and safety (weeks 2–4)

**Objective:** Eliminate P0/P1 defects and add regression coverage.

### Work packages

1. **Safe builds (`TD-001`).**
   - Introduce `BuildTarget` validation: only temp dirs or
     `<repo>/workflows/**` may be replaced.
   - Build to a temp dir and swap atomically; keep a backup on overwrite.
   - Add UI confirmation and a clear error for invalid destinations.
2. **Workflow alerts (`TD-002`, `TD-003`, `TD-005`, `TD-006`).**
   - Move the alert block outside the module loop.
   - Use dataclass `field(default_factory=...)`.
   - Escape values with `repr`/JSON; stop emitting passwords.
   - Add tests: one handler, independent instances, quote/newline bodies.
3. **Group nodes (`TD-004`, `TD-014`).**
   - Skip `None`/`group` types in the builder and add a group→workflow test.
   - Handle group/hierarchical leaves in `BuildAndRun` target mapping.
4. **Renderer/state bugs (`TD-007`, `TD-009`, `TD-017`, `TD-018`).**
   - Call the right delete API; persist the full settings schema; store folder
     state as data; propagate build failures.
5. **Git and wizard bugs (`TD-008`, `TD-010`, `TD-022`).**
   - Consistent Git result objects; conditional `conda:` directive; validated
     params.
6. **Network robustness (`TD-015`, `TD-016`, `TD-028`).**
   - Thread the pinned revision through config/docstring/list queries; add
     timeouts, status checks and retries/backoff.
7. **Temp/dependency handling (`TD-025`, `TD-026`, `TD-030`).**
   - `try/finally` cleanup, bounded dependency discovery, raise instead of
     `exit()`.
8. **Error surfaces (`TD-018`, `TD-020`, `TD-041`).**
   - Remove dead dispatch; standardise error formatting.
9. **Upstream launch blockers (`TD-051`–`TD-054`, `TD-061`).**
   - Parse the real config path; preserve target identity through expansion;
     fix dangling namespaces; retain submodule docstrings; map hierarchical leaf
     targets. These are the unchecked P0 items in EPIC #291 plus development fork #13.
10. **De-risk `grapevne` (`TD-070`).**
    - Vendor the minimal `defs`/helper API or replace it with the local schema
      core; remove the runtime `pip install`; keep an optional adapter for a
      revived package.

### Exit criteria

- All P0 and P1 items are `Fixed` with tests.
- A build containing a group, alerts with punctuation, an env-less module and a
  pinned-commit remote module succeeds end-to-end.
- `git status` is clean after build/test.

**Effort:** ~3–4 engineer-weeks. **Risk:** Medium — touches generated output and
the Electron/Python boundary; land in small PRs behind tests.

---

## Stage 2 — Contracts and tooling (weeks 5–9)

**Objective:** Make the boundaries explicit and prevent regressions.

### Work packages

1. **Typed IPC contract (`TD-021`, `TD-039`).**
   - Define request/response schemas once (TS types + Python `TypedDict` or
     Pydantic models).
   - Validate at `ProcessQuery`/`post`; return `{ok, data}` or `{ok, error}`.
   - Version the protocol; fail clearly on sidecar/app mismatch.
   - Declare all preload APIs in the shared types.
2. **Shared contract package (`TD-019`).**
   - Extract `shared/` for `api.ts`/`types.ts` (or generate into a gitignored
     directory); update both builds; remove the tracked copies.
3. **Command execution (`TD-023`).**
   - Replace string concatenation with argv arrays and `shell=False`.
   - Parse user-supplied args once with `shlex.split`.
   - Use platform APIs/libraries for terminal launch rather than shell quoting.
   - Add tests with paths containing spaces, quotes and `$`/`;`.
4. **Process lifecycle (`TD-040`, `TD-043`).**
   - Add timeouts, kill-on-timeout, structured parse errors and child cleanup.
   - Create the PTY after `whenReady`, use `os.homedir()`, handle spawn failure.
5. **Test gates (`TD-046`, `TD-050`).**
   - `pytest-cov` threshold (start at the current level, ratchet upward).
   - `mypy` on builder/runner (start permissive, tighten new code).
   - Component tests for every bug fixed in Stage 1.
   - Add a lightweight OS matrix for Python unit tests; keep full E2E on PR/nightly.
6. **Supply chain (`TD-047`).**
   - Pin Miniforge and verify checksums; pin GitHub Actions by SHA or major tag.
7. **Logging/memory (`TD-034`, `TD-038`).**
   - Explicit logging initialisation; cap the renderer log buffer.

### Exit criteria

- No `shell=True` in first-party code; no unvalidated IPC payloads.
- `api.ts`/`types.ts` have one source of truth.
- CI enforces lint, typecheck, unit tests and coverage on Ubuntu + one other OS.
- A protocol change requires a schema change and appears in the PR diff.

**Effort:** ~3–5 engineer-weeks. **Risk:** Medium–High; do it incrementally with
compatibility shims.

---

## Stage 3 — Node-first core reset (weeks 10–14)

**Objective:** Port the application core to TypeScript; reduce Python to the
Snakemake execution runtime.

**Prerequisite (TD-073):** the v2 module repository
(`kraemer-lab/grapevne-modules`), remote fetch/cache and v2 discovery are in
place. Finish v2-native module editing before switching off the legacy Python
paths.

### Work packages

1. **Core/schema extraction (`TD-021`, `TD-029`, `TD-031`, `TD-032`, `TD-062`).**
   - Stand up the TypeScript `core/` and `schema/` packages; move the model,
     serializer, validation and repository logic behind a typed API.
   - Separate `model` (nodes/ports/links), `serialize` (Snakefile/config),
     `packaging` (local/remote copies), `repositories` (manifest/remote).
   - Make serialisation pure and idempotent; stop mutating nodes.
   - Replace `YAMLToConfig` with a safe serializer or `configfile:`.
2. **Module repository v2 (`TD-056`, `TD-062`).**
   - Implement `grapevne.repo.yaml` + `module.yaml` + config/schema separation;
     provide the best-effort v1 converter.
3. **Snakemake CLI adapter (`TD-027`, `TD-057`) — done.**
   - Spawn `snakemake` with argv arrays; no imports or private APIs.
   - v9 CI job lints and runs flat/composite examples successfully.
4. **Remove the Python application path (`TD-072`) — done.**
   - Replaced GitPython with Node Git.
   - Removed `pyrunner`, PyInstaller, Python app queries, `builder/` and
     `runner/` from the repository and build scripts.
5. **Renderer graph engine (`TD-045`).**
   - One serialiser, one expander, one connector builder; unit-test groups,
     multi-port modules, partial selections and hierarchical expansion.
6. **Module wizard (`TD-044`).**
   - Rebuild against the schema/core; validate params/files; remove dead code and
     magic strings.
7. **UI as a client.**
   - Split `redux/middleware/builder.ts` (~950 lines) and
     `NodeMapEngine.tsx` (~500 lines) by responsibility; route through the core.
   - Remove the unused legacy `redux/middleware/index.ts` path if confirmed
     unused; consolidate `redux/types.ts` with shared types.
8. **Security hardening (`TD-042`).**
   - `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, CSP,
     no remote content in privileged contexts.
   - Move email secrets to the OS keychain/environment.

### Exit criteria

- The TypeScript core builds/validates a workflow headlessly and `schema/` is the
  single contract source.
- v2 module repositories work end-to-end; v1 conversion is best-effort and
  separate from the runtime.
- No Python application process, PyInstaller binary or Python import remains in
  the shipped app; Python is execution-runtime only.
- Graph serialisation has a single implementation with fixture tests.
- Electron security checklist passes; no Node access in the renderer.

**Effort:** ~6–9 engineer-weeks. **Risk:** High; use feature flags and keep the
legacy tag until the TypeScript core/Snakemake CLI parity tests pass.

---

## Stage 4 — Dependency and platform refresh (weeks 15–18)

**Objective:** Update the stack deliberately and re-baseline releases.

### Work packages

1. **Python upgrade train.**
   - **Snakemake v9 is the target; v8 is the temporary fallback; v7 is
     unsupported.** Pin Snakemake and storage plugins together, add a v9 CI
     lane, and switch the default only after the parity gate.
   - If v9 parity fails before the 0.5.0 cut, ship v8 default + v9 opt-in and
     finish in `0.5.x`.
   - `grapevne`: do not block on the dormant package; use the local contract
     from Stage 1. If it is refreshed, evaluate it through the adapter.
   - Python 3.13 everywhere; revisit `requires-python`.
2. **Node/Electron upgrade train.**
   - Electron 37 → latest supported; `node-pty`; React 19/MUI; webpack/ts-loader.
   - Rebuild native modules; verify macOS signing/notarisation and Windows
     installer.
3. **Build reproducibility.**
   - Pin Miniforge, GitHub Actions versions and Python/Node toolchains.
   - Cache dependencies; verify checksums.
4. **Release engineering.**
   - Add `CHANGELOG.md` (Keep a Changelog) and release notes.
   - Automate version consistency; tag the reset **pre-release `0.5.0`**
     (not `1.0.0`).
   - Smoke-test each artifact (zip/dmg/deb/rpm/exe) against the quickstart and
     a v2 module repository.

### Exit criteria

- A clean machine can build and run the quickstart on macOS, Linux and Windows.
- Nightly and tagged releases succeed from the same commit.
- No critical/high dependency advisories in the shipped dependency set.
- Snakemake v9 has passed the parity gate and is the default; v8 remains a
  documented fallback until the next minor, and v7 is unsupported.

**Effort:** ~3–4 engineer-weeks (mostly waiting on CI/platform verification).
**Risk:** High; keep each dependency family in its own PR with rollback.

---

## Relationship to the broader migration

Stages 0–4 above are maintenance and hardening on the development fork. Stage 5 is the
upstream cutover, performed only after the complete reset is accepted. The larger changes implied by
the open upstream backlog (#421 JSON Schema, #399 Snakemake 7/8/9, #388 module
versioning, #111/#255 monitoring, #290 foreign WMS) are specified in
[`MIGRATION_PATH.md`](MIGRATION_PATH.md). That document defines the target
architecture, compatibility strategy and phased gates. It records the approved
**Node-first core reset** (TypeScript core, UI as one client, Python only for
Snakemake execution), v2 as the only supported format, and the redesigned
module-repository layout. In short:

- **Refresh Stage 0/1** must complete before schema or core work starts.
- **Refresh Stage 2** overlaps `MIGRATION_PATH` Phase 0–1 (contract fixtures,
  typed boundaries, quality gates).
- **Refresh Stage 3** is the Node-first reset: port `builder`/`runner` into a
  TypeScript `core/`, remove PyInstaller/Python app code, and implement the v2
  repository format.
- **Refresh Stage 4** overlaps Phase 2–3 (dependency/version upgrades, Snakemake
  CLI adapter, UI integration).
- **Phase 4–5** (lockfile, dashboard, file browser, foreign WMS) follow the
  first release after the seams are stable.

Do not start a dependency or UI refresh with the expectation that it enables
schema/protocol changes; those need the compatibility work first.

## Stage 5 — Upstream cutover (only after acceptance)

**Objective:** Merge the accepted reset into upstream from a clean state.

- [ ] **S5.1** Freeze the development fork at the release candidate and run the complete
  multi-OS suite (unit, post-build, container, v2 repository).
- [ ] **S5.2** Confirm release notes/changelog, support policy and migration
  guide for v2.
- [ ] **S5.3** Sync upstream `main`; rebase/merge on a clean cutover branch;
  resolve conflicts and re-run the full suite.
- [ ] **S5.4** Open upstream PR(s) from the accepted development-fork state. Prefer one
  curated reset PR or a small ordered series; do not replay the fork history.
- [ ] **S5.5** After upstream merge, sync the development fork's `main`, update badges/URLs and
  keep `legacy-pre-reset` plus old tags available.

**Exit:** upstream `main` contains the accepted reset; all gates pass from the
same commit; the development fork's `main` is synced with upstream.

**Effort:** ~1–2 engineer-weeks (review/CI dependent). **Risk:** Medium–High;
do not merge partial reset work upstream.

## Stage 6 — Ongoing maintenance (continuous)

- **Cadence:** monthly dependency PRs; quarterly architecture review; release at
  least every 6–8 weeks.
- **Ownership:** define maintainers for `core`, `schema`, `apps` and the
  execution adapter, plus a release manager.
- **Health metrics:** CI duration/flakiness, coverage trend, open P0/P1 count,
  time-to-merge, dependency age, crash/error reports.
- **Documentation:** keep `ARCHITECTURE.md`, `TECH_DEBT.md`, `REFRESH_PLAN.md`,
  `MIGRATION_PATH.md` and `AGENTS.md` current in the same PR as behaviour
  changes.
- **Deprecation policy:** v1 is import-only; announce removal of old
  compatibility shims and support the previous release for at least one minor
  cycle after cutover.

---

## Suggested first ten pull requests

1. Docs-only: add `AGENTS.md`, `ARCHITECTURE.md`, `TECH_DEBT.md`,
   `REFRESH_PLAN.md`, `MIGRATION_PATH.md`; link from README.
2. Tooling: fix Electron ESLint + nodemapper madge/Jest mock + typecheck script.
3. Hygiene: remove tracked caches, fix shebangs and `build.sh`, `.gitignore`.
4. Release: align versions/licences, add version check, tag `v0.4.2` (legacy
   baseline) before the reset.
5. Fix + tests: group nodes and hierarchical targets (`TD-004/061`).
6. Fix + tests: workflow alerts (`TD-002/003/005/006`).
7. Fix + tests: settings persistence and delete-results (`TD-007/009/017`).
8. Docs/RFC: contract v2 + module-repository v2 + Node core/Snakemake CLI
   (`rfc/0001`–`0004`; 0003 superseded).
9. Core skeleton: `schema/` validation and TypeScript core parity fixtures
   (replace the temporary Python reference).
10. Port `builder` to TypeScript; replace GitPython; remove PyInstaller and
    `pyrunner`; then Snakemake v9/v8 CLI parity, CI coverage and dependency scan
    (`TD-046/050/072`).

---

## Risk register

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| A refactor changes generated Snakefile semantics | Medium | High | Golden-file tests for model → config/Snakefile; build sample workflows in CI. |
| Electron/Python protocol change breaks packaged app | Medium | High | Version the protocol; test sidecar against packed app in post-build. |
| Snakemake upgrade breaks private-API workaround | High | High | Pin exactly; adapter module; upgrade in isolation; E2E container test. |
| Platform-specific regressions (Windows paths/terminals) | High | Medium | Windows CI for unit tests; post-build E2E; avoid shell strings. |
| Maintainer time is limited | High | Medium | Stages are independently shippable; start with Stage 0/1, defer Stage 3. |
| Upstream becomes inactive and bot/security PRs accumulate | High | High | Do not merge upstream during the reset; cherry-pick needed security fixes into the development fork; revisit upstream PRs at cutover or maintain a documented fork policy. |
| Upstream advances during the reset, causing a painful cutover | Medium | Medium | Keep upstream read-only/frozen; sync at Stage 5 on a clean cutover branch; do not merge partial work. |
| `grapevne` stays dormant or is revived with a different API | High | High | Own the contract locally; remove runtime install; keep an optional adapter (TD-070). |
| Product direction changes (no active users) | Medium | High | Approve the direction/support policy in Stage 0; keep the core headless and UI-independent (TD-071). |
| TypeScript core port diverges from Python output | High | High | Golden fixtures from the Python builder; parity tests before removing legacy code. |
| Python runtime packaging/conda remains a pain | Medium | High | Limit Python to Snakemake execution; evaluate pixi/micromamba; pin/checksum. |
| Secret handling change disrupts users | Low | Medium | Migrate existing plaintext config once, then delete it; document. |

## Definition of done for the refresh

- No open P0/P1 items.
- Builds are reproducible and releases are tagged consistently.
- All quality gates fail closed and run on at least Ubuntu + one other OS.
- The core workflow path (load → connect → build → run → package) has automated
  coverage at unit and end-to-end levels.
- v2 is the only supported write format; v1 is import-only; a redesigned v2
  module repository works end-to-end.
- The application core is TypeScript/Node; no PyInstaller or Python application
  sidecar is shipped; Python is limited to the Snakemake/conda execution runtime.
- The support/direction policy is declared; `grapevne` is not imported by
  application code; generated workflows do not install packages at runtime.
- `AGENTS.md`, `ARCHITECTURE.md`, `TECH_DEBT.md`, `REFRESH_PLAN.md`,
  `MIGRATION_PATH.md`, `rfc/` and `adr/` reflect the shipped code and direction.
- The accepted reset is merged upstream from a clean cutover branch; the development fork is
  synced and `legacy-pre-reset` remains available.
