# Architecture Decision Records

Short records of decisions already made for the GRAPEVNE reset. ADRs capture
**what was decided and why**; RFCs capture **what is proposed and still under
review**.

- RFCs: [`../rfc/`](../rfc/README.md)
- Migration plan and decision context: [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md)
- Defect register: [`../TECH_DEBT.md`](../TECH_DEBT.md)

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-core-first-reset.md) | Core-first reset; UI becomes a client | Superseded by 0007 |
| [0002](0002-contract-v2-only.md) | Contract/scene v2 is the only supported format | Superseded by 0009 |
| [0003](0003-module-repositories-v2.md) | Module repositories may be redesigned for v2 | Accepted |
| [0004](0004-origin-development-upstream-cutover.md) | Develop/test on a fork; upstream frozen until cutover | Superseded (cutover completed 2026-12-14) |
| [0005](0005-release-and-snakemake-version-policy.md) | 0.5.0 pre-release; Snakemake v9 target, v8 fallback | Superseded by 0010 |
| [0006](0006-grapevne-optional.md) | `grapevne` is optional/dormant; own the contract locally | Superseded (`grapevne-py` archived 2026-12-14) |
| [0007](0007-node-first-core-python-execution-runtime.md) | Node-first core; Python limited to Snakemake execution | Accepted |
| [0008](0008-bundled-micromamba-runtime.md) | Bundle micromamba; create a pinned per-user Snakemake runtime | Accepted |
| [0009](0009-drop-v1-compatibility.md) | Drop v1 compatibility; support only v2 | Accepted |
| [0010](0010-pinned-snakemake-runtime.md) | Pin one Snakemake runtime; retire the compatibility layer | Accepted |

## Format

Each ADR has:

- **Status** — Accepted / Superseded / Deprecated.
- **Context** — the forces that led to the decision.
- **Decision** — the chosen option.
- **Consequences** — what becomes easier or harder.
- **References** — related RFCs, issues, docs.

ADRs are immutable once accepted; supersede rather than rewrite. RFCs may remain
Draft after an ADR is accepted when implementation details are still under
review.
