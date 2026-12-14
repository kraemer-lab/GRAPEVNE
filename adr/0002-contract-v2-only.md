# ADR-0002 — Contract/scene v2 is the only supported format

- **Status:** Superseded by ADR-0009 (v1 importer removed)
- **Date:** 2026-12-10
- **Supersedes:** none
- **References:** [`../rfc/0001-contract-v2.md`](../rfc/0001-contract-v2.md),
  [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md) §2

## Context

The current contract mixes graph metadata (`ports`, `namespace`,
`input_namespace`) into `config.yaml`, assumes `config/config.yaml` and
`workflow/Snakefile`, and has no schema validation. There is no active user base,
and the external schema package was dormant at the time of this decision (it is now retired). Maintaining v1 as a writable format
would preserve the duplication the reset is meant to remove.

## Decision

- **Schema/scene v2 is the only supported write format.**
- v1 is **import-only** through a best-effort one-way converter.
- There is no dual writer and no indefinite dual runtime.
- v2 separates module metadata, config values, repository metadata and lock
  data; JSON Schema is the source of truth.
- Generated workflows must be self-contained (no runtime `pip install`).

## Consequences

**Positive**

- One contract for Python, TypeScript, UI forms and CLI.
- Optional/multiple ports, explicit paths and validation become possible.
- Removes a large class of ambiguous-config bugs.

**Negative / costs**

- Existing modules and scenes must be converted.
- The converter is lossy in places and must report those cases.
- Old artifacts may stop being editable.

## Follow-up

- Accept RFC-0001 and implement the schema/converters.
- Keep the legacy app recoverable under `legacy-pre-reset`.
- Add v1/v2 fixture tests before deleting old paths.
