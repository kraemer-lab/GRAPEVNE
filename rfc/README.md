# GRAPEVNE RFCs

Design records for the Node-first reset. RFCs are **proposals for review** until
they reach `Accepted`; implementation follows only after acceptance.

| RFC | Title | Status | Scope |
| --- | --- | --- | --- |
| [0001](0001-contract-v2.md) | Contract v2 | Accepted | JSON Schema, module/scene/lock contracts, v1 conversion |
| [0002](0002-module-repository-v2.md) | Module Repository v2 | Accepted | Repository manifest, module layout, discovery, migration |
| [0003](0003-core-cli-service.md) | Core, CLI and Service | Superseded by 0004 | Python core/CLI/service (historical) |
| [0004](0004-node-core-snakemake-cli.md) | Node-first core and Snakemake CLI execution | Accepted | TypeScript core, Node Git, Snakemake CLI runtime |

Related records:

- [`../adr/`](../adr/README.md) — accepted architecture decisions.
- [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md) — decision record, target
  architecture and phased migration.
- [`../AGENTS.md`](../AGENTS.md) — build/test commands, conventions, branch and
  release policy.
- [`../TECH_DEBT.md`](../TECH_DEBT.md) — defect and debt register.

## Status values

- **Draft** — under review; do not implement.
- **Accepted** — approved; implementation may begin.
- **Superseded** — replaced by a newer RFC; keep for history.

## Process

1. Update the RFC in a docs-only PR on the development fork.
2. Resolve open questions in review.
3. Mark `Accepted` only when the acceptance criteria and open questions are
   closed.
4. Link the implementing PRs and update `TECH_DEBT.md` statuses.
