# ADR-0006 — `grapevne` is optional; own the contract locally

- **Status:** Superseded — `grapevne-py` retired and archived 2026-12-14
- **Date:** 2026-12-10
- **Supersedes:** none
- **References:** [`../TECH_DEBT.md`](../TECH_DEBT.md) `TD-070`,
  [`../rfc/0001-contract-v2.md`](../rfc/0001-contract-v2.md)

## Context

The external `grapevne` PyPI package supplies `Module`, `Port`, `Snakefile`
definitions and a helper that is injected into generated workflows. It is
dormant for planning, though recent work may refresh it. The helper currently
bootstraps `pip` and installs/upgrades the package at workflow runtime, which is
a reproducibility and supply-chain risk.

## Decision

- Treat `grapevne` as **optional and dormant for planning**.
- Own the contract locally through the v2 JSON Schema and core model.
- Vendor the minimal definitions/helper needed for migration, or move them into
  the core.
- Remove the runtime `pip install` from generated workflows.
- Keep an optional adapter so a refreshed `grapevne` can be adopted later.
- Do not import private `grapevne` internals.
- The application no longer imports `grapevne`; only legacy generated workflows
  may include the helper until the v2 workflow format removes it.

## Consequences

**Positive**

- No dependency on an unmaintained upstream for core behaviour.
- Generated workflows are self-contained and reproducible.
- A refreshed package can be adopted without forcing an upgrade.

**Negative / costs**

- The local contract must be maintained.
- Vendoring carries a small code-ownership burden.
- If `grapevne` is revived with a different API, an adapter is needed.

## Follow-up

- Inventory the used API surface.
- Implement the vendored/local definitions in the core.
- Add a regression test that generated workflows do not install packages.

## Retirement outcome

`kraemer-lab/grapevne-py` has been deprecated and archived. The PyPI package is
retained for historical installs only and receives no further releases or
support. GRAPEVNE v2 uses the local `runtime/grapevne_helper.py`, and exported
workflows bootstrap a pinned Snakemake 9.27.2 environment rather than installing
`grapevne` at runtime.
