# ADR-0009 — Drop v1 compatibility and support only v2

- **Status:** Accepted
- **Date:** 2026-12-12
- **Supersedes:** ADR-0002 (v1 import-only clause)
- **Related:** ADR-0003, ADR-0007, ADR-0008

## Context

The application is now v2-only in practice: repositories require
`grapevne.repo.yaml`, modules require `module.yaml`, scenes use schema version 2,
and the build/runtime path owns the v2 contract locally. The remaining v1
compatibility code is unreachable in normal use, keeps a second data model
alive, adds legacy IPC/API surface and makes tests and documentation ambiguous.

There is no active user base, and the legacy formats are not required for the
0.5.0 reset.

## Decision

- v2 is the only supported module, repository, scene and lockfile format.
- Remove the v1 importer, v1 config conversions and v1 scene/module UI paths.
- Reject v1 scenes and non-v2 repositories with a clear unsupported-format error.
- Do not maintain a dual writer, dual runtime or indefinite compatibility path.
- Keep only the `legacy-pre-reset` Git tag/artifacts for historical recovery.
- Do not add a new migration utility unless a concrete preservation requirement
  appears later.

## Consequences

**Positive**

- One contract and one mental model for the application, core, UI and tests.
- Smaller module-discovery and graph layers; fewer stale code paths.
- Legacy UI no longer exposes parameter/config behaviour that v2 cannot honour.

**Negative / costs**

- Users with v1 scenes/modules must keep an older application build or write a
  converter separately.
- `MIGRATION_PATH.md` and older user guides require archiving or rewriting.

## Follow-up

- Remove v1 documentation and fixtures.
- Add a regression test that v1 scenes are rejected.
- Record the format policy in `AGENTS.md` and `MIGRATION_PATH.md`.
