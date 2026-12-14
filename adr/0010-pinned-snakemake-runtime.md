# ADR-0010 — Pin one Snakemake runtime; retire the compatibility layer

- **Status:** Accepted
- **Date:** 2026-12-14
- **Supersedes:** ADR-0005, ADR-0006
- **References:** [`../AGENTS.md`](../AGENTS.md),
  [`../ARCHITECTURE.md`](../ARCHITECTURE.md),
  [`../TECH_DEBT.md`](../TECH_DEBT.md) `TD-057`, `TD-070`

## Context

The reset originally targeted Snakemake v9 while retaining v8 as a temporary
fallback and v7 as unsupported. In practice, the v8 series was short-lived and
was quickly superseded because of plugin churn. Maintaining multiple Snakemake
versions, or relying on whatever `snakemake` happens to be on the user's `PATH`,
adds a compatibility layer disproportionate to the project's current needs.

The old external `grapevne`/`grapevne-py` helper existed partly to centralise
v7/v8/v9 compatibility. The application now uses the dependency-free
`runtime/grapevne_helper.py`. The helper is still potentially version-sensitive,
so the runtime contract must be explicit even though the helper does not import
Snakemake directly.

## Decision

- Pin **one** Snakemake version per release. For 0.5.x that is
  **Snakemake 9.27.2** with **Python 3.13**.
- The desktop application uses the bundled micromamba runtime and its pinned
  environment.
- Exported workflows require conda or mamba, create/validate a local
  `.grapevne/env`, verify the pinned Snakemake version and then launch the
  exported master Snakefile.
- Do not use an arbitrary `snakemake` from `PATH` for exported workflows.
- Do not maintain v7 or v8 fallback adapters. Version changes are deliberate
  release changes, not implicit compatibility paths.
- Keep the CLI escape hatch for development, but reject a mismatched runtime
  version with a clear error.
- The external `grapevne`/`grapevne-py` package is retired and archived; its
  PyPI releases remain for historical installs only.

## Consequences

**Positive**

- One tested runtime, helper and generated-Snakefile contract.
- Reproducible exported workflows independent of the user's ambient Snakemake.
- No v7/v8 compatibility matrix or private-API fallback to maintain.
- Clear upgrade path: bump the pinned version and the CI gate together.

**Negative / costs**

- Users must have conda or mamba to run exported workflows.
- First execution downloads/creates a conda environment.
- Upgrading Snakemake requires a coordinated release and validation pass.

## Follow-up

- Keep CI pinned to the exact Snakemake version.
- Run a real exported-workflow bootstrap test in CI.
- Update ADR/RFC/migration text that still describes a v8 fallback.
- Keep the archived helper/module repositories as historical sources only.
