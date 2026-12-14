# ADR-0003 — Module repositories may be redesigned for v2

- **Status:** Accepted
- **Date:** 2026-12-10
- **Supersedes:** none
- **References:** [`../rfc/0002-module-repository-v2.md`](../rfc/0002-module-repository-v2.md)

## Context

The current layout (`workflows/<org>/<type>/<module>/`) requires directory
crawling, infers module type from folders, assumes `config/config.yaml`, and has
no repository-level manifest or version metadata. The platform has no active
users, so the repository format can change without preserving the old layout as
a writable contract.

## Decision

- Module repositories **may be redesigned** around `grapevne.repo.yaml` and
  `modules/<namespace>/<module>/`.
- Each module has `module.yaml` (ports, version, entrypoint, environment,
  params schema) and plain config values.
- The manifest is the primary discovery source; the GitHub API is only a legacy
  fallback.
- The old layout is **import-only** via `gvne migrate`.
- `vneyard` was replaced by `kraemer-lab/grapevne-modules` and archived on
  2026-12-14; it remains a read-only historical source, not a maintained
  repository.

## Consequences

**Positive**

- Deterministic discovery without directory crawling.
- Clear separation of metadata and values.
- Version/lockfile support and better cache keys.
- Repositories can be reorganised without breaking the runtime contract.

**Negative / costs**

- Existing repositories need conversion or replacement.
- Tooling (module wizard, discovery, cache) must be rewritten.
- The reference module repository must be rebuilt or migrated.

## Follow-up

- Accept RFC-0002.
- The v2 reference repository is `kraemer-lab/grapevne-modules`.
- `vneyard` is archived and may be used as a read-only legacy source for
  converter tests.
- Implement `gvne migrate repo` and `gvne modules list`.
