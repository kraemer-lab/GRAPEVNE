# ADR-0004 — Develop on a fork; canonical repository frozen until cutover

- **Status:** Superseded — cutover completed 2026-12-14 (PR #434)
- **Date:** 2026-12-10
- **Supersedes:** none
- **References:** [`../AGENTS.md`](../AGENTS.md) §8,
  [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md) §0.1,
  [`../REFRESH_PLAN.md`](../REFRESH_PLAN.md) Stage 5

## Context

`origin` is a maintainer development fork; `upstream` is the canonical
`kraemer-lab/GRAPEVNE` repository. Upstream `main` has not moved since the
Electron 37 merge, while the reset will make large, breaking changes. Merging
partial work upstream would expose a half-finished design and complicate review.

## Decision

- **Develop and test on the fork.** Feature branches, CI, post-build tests and
  release candidates run there.
- **Canonical upstream is read-only/frozen.** Do not push, open PRs, or merge
  upstream during the reset.
- Use the fork's `main` as the single integration branch. Feature branches are
  created on the fork and merge back into its `main`; nothing touches upstream.
- Tag `c5ba14b` as `legacy-pre-reset` before the first reset merge.
- Do not merge upstream bot PRs; cherry-pick only security fixes needed for the
  reset.
- At cutover: sync upstream on a clean branch, run the full multi-OS suite, then
  open upstream PR(s) from the accepted development-fork state.

## Consequences

**Positive**

- The reset can move quickly without upstream review churn.
- Broken intermediate states do not affect upstream users.
- The final upstream PR can be curated and tested from a known-good state.

**Negative / costs**

- Upstream issues/PRs remain untouched and may drift.
- The cutover may require conflict resolution.
- Release badges/URLs point at canonical upstream from the start; fork URLs are
  not hardcoded in shipped content.

## Follow-up

- Tag `legacy-pre-reset`.
- Verify development-fork CI and post-build workflows.
- Keep a cutover checklist in `REFRESH_PLAN.md` Stage 5.

## Cutover outcome

The reset was merged upstream on 2026-12-14 as PR #434. The upstream `main`
merge commit is `cc3d2fd`; `legacy-pre-reset` points at `c5ba14b`. Development
continues on a fork and is merged upstream through reviewed pull requests.
