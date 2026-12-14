# ADR-0007 — Node-first application core; Python limited to Snakemake execution

- **Status:** Accepted
- **Date:** 2026-12-10
- **Supersedes:** ADR-0001 (core-first reset)
- **References:** [`../rfc/0004-node-core-snakemake-cli.md`](../rfc/0004-node-core-snakemake-cli.md),
  [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md), [`../TECH_DEBT.md`](../TECH_DEBT.md)

## Context

The application logic is mostly graph manipulation, YAML/JSON serialisation,
repository discovery, validation, filesystem work and Git operations. None of
that requires Python. Python is currently used because the first implementation
chose it, and because Snakemake is a Python tool.

That choice brings a large amount of incidental complexity:

- a PyInstaller sidecar (`pyrunner`) and a one-shot JSON/stdio interface;
- every query imports `runner`, which imports Snakemake, even for builder-only
  work;
- Snakemake private APIs and version-specific conda workarounds;
- native dependency and packaging failures (`datrie`, plugins, PyInstaller);
- duplicated model logic between Python and TypeScript;
- a Python `core/` skeleton that repeats logic the UI can own in TypeScript.

Local workflow execution is still in scope, so Python cannot disappear
completely: Snakemake and its conda environments are Python-based.

## Decision

- Implement the **application core in TypeScript/Node**: graph model, build and
  serialisation, validation, repository/lockfile handling, Git and filesystem
  operations.
- Keep **Python only as an execution runtime** for Snakemake/conda. Invoke
  `snakemake` as a **CLI subprocess**; do not import Snakemake or use its private
  APIs from application code.
- Remove the PyInstaller `pyrunner` path. There is no shipped Python JSON
  dispatcher or Python application service.
- Use one pinned Snakemake runtime per release (ADR-0010); no v7/v8 fallback.
- The Python `core/` reference has been replaced by the **TypeScript `core/`**.
- Generated workflows remain Snakemake workflows. The `grapevne` helper is
  legacy/optional; the app no longer imports the `grapevne` package.

## Consequences

**Positive**

- No PyInstaller, no Python application packages, no Python shim.
- Faster startup and simpler debugging for build/validate operations.
- One language for graph/build/UI logic; fewer duplicate models.
- Python footprint is limited to the execution runtime (Miniforge/Snakemake)
  and any conda environments the workflow needs.
- Snakemake upgrades are isolated to CLI behaviour instead of private imports.

**Negative / costs**

- The builder model/serializer must be ported to TypeScript.
- GitPython must be replaced with Node Git.
- Lint/DAG/tokenize features either move to `snakemake` CLI calls, are
  reimplemented, or are removed if unused.
- Snakemake CLI output parsing is still a compatibility surface (less brittle
  than private APIs, but not free).
- The application core is TypeScript/Node and must not regress into Python.

## Follow-up

- Accept RFC-0004 and implement the TypeScript core.
- Port `builder` with the existing Python tests/golden output as fixtures.
- Replace GitPython with Node Git.
- Delete `pyrunner`, `builder` and `runner` from the shipped app after parity;
  keep the `legacy-pre-reset` tag for reference.
- Keep Miniforge/Snakemake as the execution runtime and evaluate `pixi` for
  reproducible runtime provisioning.
