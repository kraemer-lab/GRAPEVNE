# ADR-0008 — Bundle micromamba and create a per-user Snakemake runtime

- **Status:** Accepted
- **Date:** 2026-12-11
- **Supersedes:** none
- **Related:** ADR-0007 (Node-first core; Python execution only), `TECH_DEBT.md` TD-047/TD-057, `.github/workflows/micromamba-spike.yml`

## Context

The Node-first reset removes the Python application sidecar and leaves
Snakemake plus conda as the external execution runtime. Requiring users to
install conda, mamba and a compatible Snakemake version themselves is the
largest remaining installation and support burden, especially on native
Windows.

Full Miniforge is a large dependency and the previous runtime scripts
downloaded unpinned `latest` artifacts. The application needs a small,
reproducible runtime that can create per-rule Snakemake conda environments and
work on macOS, Linux and Windows without WSL for portable/Python-only modules.

## Decision

- Bundle a pinned `micromamba` binary as an Electron `extraResource`.
- Download the correct per-platform binary at build time with
  `electron-app/scripts/fetch-micromamba.mjs`, verify its published SHA-256,
  and do not commit it.
- On first workflow run, create a pinned Snakemake v9 environment under the
  Electron `userData` directory (`runtime/envs/gvne`) from `conda-forge` and
  `bioconda` with strict channel priority.
- Generate conda compatibility shims (`conda`, activation scripts and a Python
  adapter) so Snakemake can create and activate per-rule environments through
  micromamba.
- Pin the runtime to the application release: a runtime change requires a
  `RUNTIME_VERSION` bump and a new app release. The app does not self-update the
  environment outside that policy.
- Keep the manual micromamba spike workflow as a cross-platform compatibility
  gate.

## Consequences

- The first run requires network access; later runs use the prepared
  environment.
- The installer grows by the micromamba binary size (roughly 15 MB per
  platform).
- The app and the exported workflow have different runtime ownership: exported
  workflows still require the user to provide Snakemake/conda.
- Native Windows is supported for portable and Python-only modules. Modules
  that require Unix shell utilities remain a future optional WSL backend.
- Snakemake upgrades are explicit app-release work, not silent background
  updates.
