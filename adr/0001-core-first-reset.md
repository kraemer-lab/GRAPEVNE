# ADR-0001 — Core-first reset

- **Status:** Superseded by ADR-0007
- **Date:** 2026-12-10
- **Supersedes:** none
- **Superseded by:** [`0007-node-first-core-python-execution-runtime.md`](0007-node-first-core-python-execution-runtime.md)
- **References:** [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md),
  [`../rfc/0003-core-cli-service.md`](../rfc/0003-core-cli-service.md)

## Context

The current application bundles the build/run core inside a PyInstaller sidecar
invoked by Electron. The build model, serializers and execution logic are only
reachable through the desktop UI, and the graph model is partly duplicated in
TypeScript. The external `grapevne` package was dormant at the time of this decision (it is now retired), and there is no active
user base, so the project can choose a cleaner boundary rather than preserving
every existing path.

## Decision

Adopt a **core-first reset**:

- Extract a headless Python core for the schema, module model, build,
  validation, repository resolution, execution adapters and CLI.
- Keep the Python language and Snakemake execution; this is not a rewrite.
- Make the Electron/React app **one client** of the core.
- Keep an optional CLI/CI/notebook surface open.
- Use a strangler transition: keep the current sidecar path until core/CLI
  parity tests pass.

## Consequences

**Positive**

- The core can be tested and used without Electron.
- UI and core share one contract and one graph implementation.
- The desktop shell becomes replaceable without rewriting the engine.
- CI can validate build/run behaviour headlessly.

**Negative / costs**

- Requires extracting a clean API and CLI.
- Temporary duplication while the old and new paths coexist.
- Packaging and service lifecycle must be redesigned.

## Follow-up

- Implement `core/` and `schema/` per RFC-0003.
- Add golden fixtures and CLI parity tests before routing the UI.
- Tag `legacy-pre-reset` before the first reset merge.
