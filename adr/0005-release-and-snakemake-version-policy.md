# ADR-0005 — Release and Snakemake version policy

- **Status:** Superseded by ADR-0010 (pinned runtime; no v8 fallback)
- **Date:** 2026-12-10
- **Supersedes:** none
- **References:** [`../rfc/0003-core-cli-service.md`](../rfc/0003-core-cli-service.md)
  §9, [`../TECH_DEBT.md`](../TECH_DEBT.md) `TD-057`

## Context

The current runner pins `snakemake<9` (lock shows 8.30.0), uses Snakemake 8
private APIs and an import-time conda version monkey-patch. Snakemake v7 is
legacy; v9 is the current target but may require further adaptation. The reset
is a pre-release, not a 1.0 commitment.

## Decision

- First reset release is **`0.5.0`, explicitly pre-release**. Do not use `1.0.0`
  until the reset has been validated.
- **Snakemake v9 is the target; v8 is a temporary fallback; v7 is unsupported.**
- Put all version-specific behaviour behind an `ExecutionAdapter`.
- The adapter invokes the `snakemake` CLI from the execution runtime; it does
  not import Snakemake into application code (ADR-0007).
- Pin Snakemake and storage plugins as a set.
- v9 becomes default **only after the parity gate**:
  build/lint/DAG/list/run/delete-output, groups/hierarchy, config-path variants,
  plugin/container tests, no private API outside the adapter, and full multi-OS
  post-build/E2E.
- If parity fails before the 0.5.0 cut, ship v8 default + v9 opt-in and finish in
  `0.5.x`.
- Keep a CI lane for the next major.

## Consequences

**Positive**

- The reset is not blocked by Snakemake churn.
- Version changes are contained in one adapter.
- The release version signals pre-release status honestly.

**Negative / costs**

- Two adapters must be maintained during the transition.
- v9 plugin compatibility remains a risk.
- A future v10 will require another adapter update.

## Follow-up

- Implement the adapter and parity harness.
- Add v9/v8 CI lanes.
- Update `TD-057` as the gate passes or slips.

## Superseding decision

ADR-0010 replaces the v9-target/v8-fallback policy with a single pinned
Snakemake runtime (9.27.2) for the application and exported workflows. The
v8 fallback and compatibility layer were never adopted.
