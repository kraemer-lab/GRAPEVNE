# GRAPEVNE Migration Path — Broader Architectural Change

> **Design proposal only.** No application code is changed by this document.
> Baseline: pre-reset `c5ba14b` (2026-01-15, tag `legacy-pre-reset`). The reset
> was merged upstream as `cc3d2fd` on 2026-12-14 (PR #434).
>
> This document covers changes that are too large for `REFRESH_PLAN.md`’s
> maintenance stages. It links the upstream issue backlog and the dormant
> `grapevne` dependency to a target architecture and a compatibility-aware
> migration sequence. See [`TECH_DEBT.md`](TECH_DEBT.md) for the defect register,
> [`ARCHITECTURE.md`](ARCHITECTURE.md) for the current system, and
> [`rfc/`](rfc/README.md) for the contract/repository/core design records.
> Accepted decisions are recorded in [`adr/`](adr/README.md).
>
> **Amendment 2026-12-12:** [ADR-0009](adr/0009-drop-v1-compatibility.md)
> removes v1 compatibility and the planned v1 importer. v2 is the only supported
> format. References to v1 import/migration below are historical unless
> explicitly retained for the `legacy-pre-reset` artefact.

> **Amendment 2026-12-10:** [ADR-0007](adr/0007-node-first-core-python-execution-runtime.md)
> and [RFC-0004](rfc/0004-node-core-snakemake-cli.md) supersede the
> Python-application-core aspects of this plan. The target application core is
> **TypeScript/Node**; Python is limited to the **Snakemake/conda execution
> runtime** and is invoked through the CLI. Where older sections below say
> “Python core” or “Python sidecar”, read the amended direction: TypeScript core,
> no PyInstaller, Python runtime only.

## 0. Decision record

| Date | Decision | Status |
| --- | --- | --- |
| 2026-12-10 | Initial core-first reset: headless core, UI as one client. Superseded by the Node-first decision below. | Superseded by ADR-0007 |
| 2026-12-10 | **Schema/scene v2 is the only supported format.** v1 is import-only via a best-effort one-way migration tool; no dual writer or indefinite dual runtime. | Superseded by ADR-0009 |
| 2026-12-10 | **Module repositories may be redesigned** for v2. Existing repos can be migrated or replaced; the old layout is not a permanent contract. | Approved |
| 2026-12-10 | Treat `grapevne` as an optional/dormant dependency; own the contract locally and remove runtime installation. | Approved |
| 2026-12-10 | Develop and test on a development fork; keep canonical upstream read-only and merge upstream only after the complete reset is accepted. | Approved |
| 2026-12-10 | First reset release is **0.5.0 (pre-release)**. Target **Snakemake v9** with **v8 as fallback**; v7 unsupported. v9 is default only after the parity gate. | Approved |
| 2026-12-10 | **Node-first application core**: TypeScript/Node owns build/validate/repo/Git; Python is limited to the Snakemake/conda execution runtime and invoked via CLI. Remove PyInstaller/pyrunner. | Approved (ADR-0007) |

Implementation has started: the v2 schemas and the initial TypeScript/Node core
(schema/model/repository validation, flat/composite build, lockfile, Node Git,
Snakemake CLI adapter and `gvne` CLI) exist. Local and remote v2 discovery,
core build, Node Snakemake build-and-run, remote fetch/cache and v2 scene
lockfiles and save/load are wired into Electron. The default repository is
`kraemer-lab/grapevne-modules`. The PyInstaller/Python application sidecar has
been removed; v1 formats and the importer were removed (ADR-0009).
Each decision is also recorded in [`adr/`](adr/README.md) (ADR-0001–0007).

**Migration status:** the v2-only application path is in place, including local
and remote repositories, v2-native editing, the v2 module wizard, legacy scene
import and lockfile output. Remaining work is release validation and expanded
packaged E2E coverage (TD-074).

### 0.1 Repository workflow

- **Canonical upstream (`kraemer-lab/GRAPEVNE`) is active again.** The v2 reset
  was merged on 2026-12-14 (`cc3d2fd`, PR #434); upstream bot PRs are triaged
  against the rebuilt tree.
- **Development happens on a separate development fork.** GitHub Actions,
  post-build tests and release candidates run there.
- **Integration branch:** the fork's `main` tracks upstream `main`. Feature
  branches are created on the fork and merged upstream through reviewed pull
  requests.
- **Legacy baseline:** tag `c5ba14b` as `legacy-pre-reset` (or similar) before
  the first reset merge so the old application and fixtures remain recoverable.
- **Upstream cutover:** only after the final gate, sync upstream, resolve, run
  the full multi-OS suite, then open a single upstream PR (or a small curated
  series) from the accepted development-fork state.

## 1. Why a broader change is needed

The current architecture is sound for a single-user desktop tool, but several
open upstream items all point at the same structural limits:

| Driver | Issue(s) | Structural limitation |
| --- | --- | --- |
| Schema-driven configuration and UI widgets | #421 | The module/config model is bespoke YAML (`ports`, `namespace`, `params`) and duplicated between Python and TypeScript. |
| Snakemake 7/8/9 support | #399 (history: #146, #189) | The runner uses Snakemake 8 private APIs and unpinned plugins; there is no version adapter or capability contract. |
| Module versioning and reproducibility | #388 | Commit pinning is ad hoc; there is no lockfile, update flow or cache. |
| Dangling/optional ports | #308 | Ports and namespaces carry both graph connectivity and semantic metadata, with no explicit optionality. |
| Hierarchical validation/targets | #103, fork#13 | Expansion mutates the model and loses identity (target node, docstrings, original names). |
| Monitoring and dashboards | #111, #255 | Execution is a stdout stream; there are no structured run events or history. |
| Extensibility | #290, #306, #213, #278 | Execution is hard-wired to Snakemake; UI and config models are closed to new parameter types and file browsing. |
| Local reproducibility/robustness | #397, #16 | Repository/config state is path- and name-based, with implicit defaults rather than explicit contracts. |
| Packaging/Python footprint | PyInstaller/pyrunner | Application logic is written in Python and frozen, even where TypeScript would do; Snakemake is imported rather than invoked as a CLI. |

These are not independent bugs. They are symptoms of three missing seams:

1. **A versioned contract** for module config, scenes and build artifacts.
2. **A stable service boundary** between the UI and the build/run core.
3. **An execution abstraction** that isolates Snakemake versions and allows
   other backends.

### 1.1 Decisions and assumptions (2026-12-10)

The direction is now decided; the remaining assumptions are implementation
constraints.

1. **Node-first reset (decided; ADR-0007).** Build a headless
   **TypeScript/Node** core (schema, module model, build/validate, execution
   adapter, CLI) and make the Electron/React app one client. Python remains only
   as the Snakemake/conda execution runtime.
2. **v2 only (decided).** JSON Schema/scene v2 is the only supported format.
   v1 is handled by a best-effort, one-way migration tool. There is no dual
   writer and no indefinite dual runtime.
3. **Module repositories may be redesigned (decided).** The old
   `workflows/<org>/<type>/<module>` layout is not a permanent contract.
   Repositories can migrate to the v2 layout or be replaced. Keep an importer
   for demo/test fixtures and migration, not for permanent compatibility.
4. **No active user base (assumption).** The maintainer reports the platform is
   not in active use. Compatibility remains a product choice; breaking changes
   are acceptable when recorded and migrated.
5. **`grapevne` is retired.** The PyPI package and `grapevne-py` repository are
   archived; releases remain for historical installs only. GRAPEVNE owns the
   contract locally and does not depend on upstream releases or runtime
   installation.

*Terminology:* `grapevne` (lowercase) is the external PyPI helper package;
**GRAPEVNE** (uppercase) is this desktop application/repository. “Refresh”
below refers to refreshing the package, the application, or both; the decision
record above should be read accordingly.

## 2. Compatibility targets (not indefinite preservation)

The following are the compatibility rules for the reset. They are deliberately
narrower than “everything must keep working forever”.

- **New and supported:** schema/scene/v2 module repositories, the headless core,
  **Snakemake v9 (default after parity)**, and the declared OS matrix.
- **Import-only:** v1 modules/scenes and the old repository layout, via a
  best-effort one-way converter. No guarantee of round-trip editing.
- **Not supported:** Snakemake v7, old binary bundles, renamed app bundles,
  obsolete OS versions, and arbitrary third-party v1 repository layouts.
- Snakemake v8 remains a temporary fallback until v9 passes the parity gate;
  v9 is the intended default for the 0.5.0 reset release.
- Existing module repositories may be **migrated or replaced**. The legacy
  `kraemer-lab/vneyard` repository has been replaced by
  `kraemer-lab/grapevne-modules` and archived; it is not a maintained schema
  constraint.
- The app remains local-first. A headless core may be usable in CI/notebooks,
  but this is not a move to a hosted service.
- The Python runtime is limited to Snakemake/conda execution. The application
  core is TypeScript/Node; there is no Python application sidecar.

### 2.1 Legacy policy (decided)

| Tier | Examples | Promise |
| --- | --- | --- |
| **Supported** | Schema v2, scene v2, v2 module repositories, Snakemake v9 (default after parity), current OS matrix | Fully supported; tested in CI. |
| **Import-only** | v1 `config.yaml` with `ports`/`namespace`, old `scene.json`, old module descriptors and old repository layout | Best-effort one-way conversion; no guarantee of round-trip editing. |
| **Unsupported** | Snakemake v7, pre-0.4 scenes not covered by the converter, renamed/relocated app bundles, obsolete OS versions | Documentation only. |

This policy is recorded in TD-071 and the decision record above.

## 3. Target architecture

```mermaid
flowchart LR
  subgraph Renderer
    UI[React UI]
    Client[Typed IPC client]
  end

  subgraph Desktop[Electron main + Node/TypeScript core]
    Router[Request router + schema validation]
    Registry[Module registry + cache]
    Lock[Project lockfile]
    Model[Contract model]
    Serializer[Snakefile/config serializer]
    Adapter[Execution adapter / CLI spawn]
    Git[Git adapter]
    Events[Run event bus + history]
    Settings[Settings/secrets]
    Legacy[Legacy v1 importer]
  end

  subgraph Runtime[Python execution runtime]
    Snakemake[Snakemake v9/v8 CLI]
    Conda[Conda/mamba environments]
  end

  UI --> Client --> Router
  Router --> Registry
  Router --> Model
  Router --> Adapter
  Router --> Events
  Router --> Settings
  Registry --> Lock
  Model --> Serializer
  Git --> Registry
  Legacy --> Model
  Adapter --> Snakemake
  Snakemake --> Conda
  Adapter -. future .-> WMS[Foreign WMS handover]
  Adapter --> Events
  Events --> UI
```

### 3.1 Contract layer

A versioned JSON Schema becomes the single source of truth for:

- module configuration (`config.yaml` / `config.json`),
- ports, namespaces and optionality,
- parameter types and UI hints (`x-grapevne-ui`),
- scene/module descriptors,
- build/lock artifacts.

Generated TypeScript types (and optional non-shipped Python reference
validators) are derived from the schema (or validated against it) so the UI and
core cannot drift. The schema also **replaces the parts of `grapevne.defs`
currently imported by the builder** and becomes the local source of truth if the
package stays dormant.

A headless TypeScript core (library + `gvne` CLI) exposes the same contract so
the UI is one client among possible adjacent surfaces. The legacy importer is a
small, isolated module that reads v1 config/scene/module descriptors and
converts them to v2; it is not a second runtime.

### 3.2 Service layer

Replace the one-shot “spawn PyInstaller per query” model with a **Node/TypeScript
core** running in the Electron main process (or a child Node process if
isolation is needed). The core exposes a typed, versioned API and optional IPC
protocol:

- request IDs, cancellation and timeouts,
- progress/event notifications,
- batch operations (e.g. load module list + metadata),
- version negotiation for the UI,
- a one-shot CLI/debug mode.

There is no Python application service or JSON dispatcher.

### 3.3 Execution layer

Define an execution adapter interface:

```text
probe() -> capabilities
build(model, options) -> build artifact + diagnostics
validate(artifact) -> result
run(artifact, options) -> run_id + event stream
cancel(run_id)
status(run_id)
```

The adapter invokes the **`snakemake` CLI** from the Python execution runtime
using argv arrays; it does not import Snakemake or use private APIs. Implement
the adapter for v8 first as a fallback, then v9 behind a capability probe.
Foreign workflow systems are handled later through Snakemake’s `handover`
directive rather than a second orchestrator.

### 3.4 State layer

Add explicit, versioned state:

- **Project lockfile** (`grapevne.lock.json`) recording module repo, resolved
  ref/commit, config hash and schema version.
- **Module cache** keyed by repo/commit/path.
- **Run history** (SQLite or JSONL) with structured events for the dashboard.
- **Settings schema** with migration and secret storage in the OS keychain.

### 3.5 Target repository layout (provisional)

The reset does not require a big-bang directory rename. The target shape is:

```text
GRAPEVNE/
├── schema/                 # JSON Schema sources + generated types (generated/ ignored)
│   ├── module.schema.json
│   ├── scene.schema.json
│   ├── repo.schema.json
│   └── lock.schema.json
├── core/                   # TypeScript/Node core package + gvne CLI
│   └── src/
│       ├── model.ts        # nodes, ports, optionality, links
│       ├── build.ts        # graph -> Snakefile/config
│       ├── expand.ts       # composite module expansion
│       ├── lock.ts         # lockfile
│       ├── execute.ts      # Snakemake CLI adapter
│       ├── repositories.ts # GitHub/local repo discovery
│       └── git.ts          # Node Git adapter
├── apps/
│   ├── desktop/            # current electron-app (Electron main/preload/IPC)
│   └── ui/                 # current nodemapper (React shell)
├── runtime/                # grapevne_helper.py + Miniforge/Snakemake provisioning
├── examples/v2-repo/       # tracked reference modules/scenes
├── tools/
│   └── migrate-v1/         # one-way v1 module/scene/repo converter
└── tests/
    └── fixtures/           # flat, multi-port, hierarchical, alerts, legacy
```

Names are provisional. The legacy Python `builder`/`runner` have been removed;
the Node core owns build/Git and the CLI adapter owns execution. `schema/` owns
the contract and `runtime/` contains the dependency-free workflow helper.

### 3.6 Module repository v2 (redesignable)

The old `workflows/<org>/<type>/<module>/` layout is not a permanent contract.
A v2 repository separates **metadata**, **configuration values** and
**workflow code** so the UI and CLI can list, validate and build modules without
crawling or guessing paths.

```text
<repo>/
├── grapevne.repo.yaml       # repository manifest
└── modules/
    └── <namespace>/
        └── <module>/
            ├── module.yaml        # identity, version, ports, entrypoint, env
            ├── config/
            │   └── config.yaml    # default parameter values only
            ├── params.schema.json # optional JSON Schema for params
            ├── workflow/
            │   ├── Snakefile
            │   ├── envs/
            │   └── scripts/
            ├── resources/
            └── tests/
```

Illustrative `module.yaml`:

```yaml
schema_version: 2
name: copy_run
title: Copy run
version: 1.0.0
description: Copy an input file to a result namespace.
ports:
  - ref: in
    label: Input
    optional: false
    multiple: false
outputs:
  - ref: out
    namespace: out
    label: Result
params:
  schema: params.schema.json
  defaults: config/config.yaml
entrypoint: workflow/Snakefile
environment: workflow/envs/env.yaml
# Optional composite module:
# scene: scene.json
# ports[].mapping: { node, port }
# outputs[].mapping: { node }
```

Illustrative `grapevne.repo.yaml`:

```yaml
schema_version: 2
name: vneyard
modules:
  - path: modules/Tutorial/copy_run
    version: 1.0.0
```

Benefits:

- One place for ports/optionality/widget hints (resolves #308 and the custom
  metadata in config files).
- Config values remain plain Snakemake config; JSON Schema validates them
  (#421).
- The `entrypoint`/config path is explicit (#16), instead of assuming
  `workflow/Snakefile` and `config/config.yaml`.
- A manifest makes module listing fast and lockfile-friendly (#388).
- Repositories can be reorganised or replaced without being constrained by the
  legacy layout; `tools/migrate-v1` converts old repos best-effort.
- Composite modules embed a v2 scene and map boundary ports/outputs to internal
  nodes; this replaces the old Snakefile/config expansion convention.
- Runtime connectivity is passed in a reserved `gvne` config block; module
  authors use `runtime/grapevne_helper.py` (`input`/`output`/`param`) instead of
  reading framework keys directly.

## 4. Design decisions and options

### D1 — Configuration contract

| Option | Pros | Cons | Recommendation |
| --- | --- | --- | --- |
| Keep bespoke YAML | No migration | Duplicated logic, no validation/widgets, blocks #421 | Reject |
| JSON Schema + `x-grapevne` | Standard validation, generated types/forms, Snakemake-native, supports #421 | Schema design and migration effort | **Adopt (v2 only)** |
| Fully custom typed DSL | Flexible | Reinvents schema, tooling burden | Reject |

**Decision:** schema v2 with `schema_version` and `$schema`. Use
`x-grapevne-ports`, `x-grapevne-ui` and `x-grapevne-optional` extensions for
graph/UI semantics so the base config remains valid Snakemake JSON Schema. v2 is
the **only writable format**. v1 is supported by a one-way converter for
existing modules/scenes during migration; there is no dual writer.

### D2 — Process model

| Option | Pros | Cons | Recommendation |
| --- | --- | --- | --- |
| Keep one-shot PyInstaller sidecar | Simple isolation | High latency, no cancellation/events, stdout protocol, packaging fragility | Remove |
| Long-lived Python daemon | Reuses Python core | Keeps Python application footprint and PyInstaller/runtime complexity | Reject |
| **Node/TypeScript core in Electron main** | One language for app logic; fast; no PyInstaller; Python only for execution | Requires porting builder/model/Git | **Adopt** |
| Headless Node core + CLI, UI as a client | Reusable in CI/notebooks; decouples UI; supports adjacent direction | Requires extracting a clean API | **Adopt in parallel** |
| Port Snakemake itself to TS | One runtime | Reimplements Snakemake/conda; infeasible | Reject |

**Decision (approved; ADR-0007):** move the application core to TypeScript/Node.
Do not keep a Python application daemon or PyInstaller sidecar. Use a strangler
pattern used during the reset is complete: the TypeScript core and Snakemake CLI
adapter are the application path, and the legacy Python builder/runner have been
removed. Python remains only as the Snakemake/conda execution runtime.

### D2b — Product surface (decided)

| Direction | Description | Status |
| --- | --- | --- |
| In-place refresh | Keep the Electron app, modernise internals. | Rejected for this reset |
| **Node-first reset** | Build the TypeScript core; rebuild the desktop UI on it; allow CLI/CI/notebook clients. | **Chosen** |
| UI pivot | Replace Electron with Tauri or a web/local-server UI. | Deferred until the core/API is stable |
| Narrowing | Drop the GUI; ship schema/build/validate CLI and module tooling. | Remains possible; Node-first core preserves the option |

The migration phases below are written for the Node-first reset. The UI pivot or
narrowing options reuse the same contract/service/execution work, so no effort
is wasted.

### D3 — Execution backend

**Decision:** adapter interface + capability probe. **Target Snakemake v9; keep
v8 as a temporary fallback; v7 is unsupported.** The adapter invokes the
`snakemake` CLI from the Python execution runtime; it does not import Snakemake
or use private APIs. v9 becomes the default only after the full build/run/lint/
container and multi-OS parity suite passes. Pin Snakemake and all storage
plugins together. If v9 parity is not ready for `0.5.0`, ship v8 default + v9
opt-in and finish in `0.5.x`. Foreign WMS only via `handover` after the adapter
is stable.

### D4 — Module identity and versioning

**Decision:** commit-pinned modules plus a project lockfile. Semver/tags in the
v2 `module.yaml`/repository manifest are metadata, not the source of truth. A
module update is an explicit operation with a diff/pinning UI. Cache by
`(repo, commit, subpath, content-hash)`. The v2 repository manifest enables
listing and locking without GitHub directory crawling.

### D5 — Security/trust

**Decision:** treat remote modules as untrusted code:

- explicit provenance (repo/commit) in the lockfile,
- a review/consent prompt before first execution of a remote module,
- no secrets in build artifacts,
- sandboxed renderer, argv-based process execution, path confinement,
- optional signature/allowlist for curated repositories.

### D6 — Observability

**Decision:** structured events from the execution adapter, not log scraping.
Start by emitting coarse events around Snakemake invocation; refine with
`--stats`/report data or a small Snakemake plugin if needed. Store run history
locally. Keep raw logs for debugging.

### D7 — Runtime packaging

**Decision:** remove PyInstaller entirely. The app ships no Python application
package or sidecar. Ship/provision a **Python execution runtime** only for
Snakemake/conda (Miniforge, `pixi`, or a prebuilt micromamba env; evaluate the
smallest reproducible option). Keep the runtime pinned and checksummed. The
TypeScript core is bundled with Electron like normal Node code.

### D8 — Platform and ecosystem options considered

| Option | Assessment | Decision |
| --- | --- | --- |
| Keep Electron + React/MUI/React Flow | Existing investment, mature packaging, native terminal/PTY support. Security needs hardening (TD-042). | **Keep as the first client** after the Node-first reset. |
| Headless core + CLI, UI as one client | Reuses the build/run logic; enables CI/notebook/adjacent products; makes the UI replaceable; removes dependency on one shell. | **Chosen** (see D2). |
| Move to Tauri (Rust shell) | Smaller bundles and a stricter security model, but a full shell rewrite and new native integrations. No user-facing blocker justifies it now. | Defer; revisit after the core/API and security work. |
| Web-only application | Loses local filesystem/terminal/conda integration unless a local agent is added; turns a desktop tool into a hosted product. | Reject for now. |
| Rewrite builder/runner in TypeScript | Removes the Python app footprint and PyInstaller; reimplements graph/serialisation logic with golden tests. | **Chosen** (ADR-0007); port incrementally with parity fixtures. |
| GitHub repositories as module source | Simple, already supported, matches `vneyard`; no package registry required. | **Keep**; add optional index/cache, not a hard dependency. |
| OCI/conda-pack module registry | Better provenance/versioning but adds infrastructure and publishing workflow. | Optional later; lockfile works with GitHub first. |
| Local-only execution | Matches current product; HPC/cloud execution would need profiles, credentials, remote FS. | Keep local; add Snakemake profile support as an extension, not a rewrite. |
| SQLite for cache/history | Useful for module cache and run dashboard; not a source-of-truth for user projects. | **Adopt selectively** in Phase 3–5. |
| Execution runtime: Miniforge vs `pixi`/micromamba | Python is now only needed for Snakemake/conda; choose the smallest reproducible runtime. | Evaluate during Phase D; Miniforge remains interim. |

### D9 — Ownership of the semantic contract

`grapevne` (PyPI) currently defines `Module`, `Port`, `Snakefile` and the helper
injected into workflows. It is effectively part of GRAPEVNE’s public schema but
is **dormant and versioned independently**. The migration should therefore:

- make the local JSON Schema the source of truth and stop importing
  `grapevne.defs` in new code;
- vendor the minimal definitions/helper needed for legacy modules, or move them
  into the core;
- remove the runtime `pip install --upgrade grapevne` from generated workflows;
- keep an optional adapter so a **refreshed** `grapevne` can be adopted if it
  provides value;
- avoid importing private `grapevne` internals;
- **remove `grapevne` from the application code entirely** (ADR-0006/0007);
  only legacy generated workflows may include the helper;
- document the final policy (vendor, replace or adapter) in `AGENTS.md`.

If `grapevne` is revived with a new API, treat it as a new optional integration,
not a forced upgrade for existing artifacts.

## 5. Migration phases

Each phase is independently shippable and has a compatibility/rollback story.
Phases map onto `REFRESH_PLAN.md` stages but are larger.

### Phase 0 — Freeze and characterise (decision approved)

- Freeze the current application as a legacy baseline (tag/branch) and capture
  golden Snakefile/config output for representative workflows (flat, multi-port,
  hierarchical, remote, alerts).
- Add the decision record, issue/PR map, `grapevne` status and this migration
  plan to the repository.
- Establish Stage 0 quality gates from `REFRESH_PLAN.md`.
- Convert the approved direction into the support policy in §2.1/TD-071.
- Inventory the `grapevne` API surface actually used and pick vendor / replace /
  adapter (TD-070).

**Exit:** golden fixtures committed; baseline commands green; decision/support
policy recorded; no ambiguity about what is legacy.

### Phase 1 — Contract and module repository v2 (one-way import)

1. Stand up the TypeScript `core/` package and `schema/` and specify JSON Schema
   v2 with `schema_version`, `$schema`, ports/optionality, UI hints and
   module/repository metadata; make it the local replacement for the used
   `grapevne.defs` surface.
2. Specify the v2 module repository layout (`grapevne.repo.yaml` + `module.yaml`
   + config/schema separation).
3. Add a **one-way v1 converter** for old modules, scenes and repository
   layouts; it is best-effort and not a runtime path.
4. Generate TypeScript types and validate with the shared schema; add golden
   tests for v1 conversion and v2 output. Python is not a runtime dependency of
   the application core.
5. Make the module wizard, builder and new modules emit v2 by default; convert
   the `vneyard` fixtures or replace them.
6. Remove the runtime `grapevne` install and add `schema_version` to scenes and
   build artifacts.

**Compatibility:** v1 is import-only; v2 is the only supported write format.
Rollback: keep the legacy tag and converter; do not restore a second live writer.

**Exit (Gate A):** all target tutorial modules import and build under v2;
schema validation rejects malformed configs; UI forms are generated for at least
strings, numbers, booleans, enums and files; generated workflows perform no
runtime package installation; at least one redesigned v2 module repository
works end-to-end.

### Phase 2 — Execution adapter (Snakemake CLI, v9 target/v8 fallback)

1. Introduce a TypeScript `ExecutionAdapter` that spawns `snakemake` with argv
   arrays (`shell: false`).
2. Remove the Python Snakemake imports/private-API workarounds; version
   differences are handled by CLI capabilities.
3. Pin Snakemake and storage plugins as a set in the execution runtime; add a
   `snakemake --version` capability probe.
4. Add a **v9 CI lane** running build/lint/DAG/run, container tests and the
   multi-OS post-build suite; v8 runs the same suite as the fallback.
5. Surface adapter/version in logs and build metadata.
6. Make v9 the default only when the parity gate passes; otherwise ship v8
   default + v9 opt-in for `0.5.0` and finish in `0.5.x`.

**Compatibility:** v9 is the target default; v8 remains selectable as a fallback
for the transition. v7 is unsupported. Rollback: force the v8 adapter.

**Exit (Gate B):** v9 adapter passes the same E2E suite on all supported OSes;
plugin conflicts are eliminated by a single lockfile; no Snakemake import or
private API exists in application code. If the gate is not met, the fallback
path is explicitly released and documented.

### Phase 3 — Node core, CLI and UI integration

1. Complete the TypeScript core: load/validate modules, build/validate
   workflows, run/status, convert legacy artifacts.
2. Expose a typed API to the renderer; keep an optional CLI (`gvne`) for CI and
   debugging. No Python daemon, PyInstaller or JSON sidecar.
3. Replace `builderAPI`/`runnerAPI` handlers in Electron with core calls.
4. Move Git/filesystem operations to Node; remove GitPython.
5. Implement cancellation/timeouts and run events around the Snakemake CLI.
6. Route one domain at a time (display → builder → runner → settings) and
   compare outputs with the legacy path.

**Compatibility:** legacy handlers remain until the TS core parity tests pass.
Rollback: switch the feature flag back to the legacy path.

**Exit (Gate C):** the TS core builds/validates a workflow in CI without
Electron; UI handlers use the core; no Python application process is spawned;
cancellation works; no stray processes.

### Phase 4 — Module identity, lockfile and cache

1. Define `grapevne.lock.json` (modules, repository manifest version, refs,
   commits, content/config hashes, tool and schema versions).
2. Write the lockfile on build and read it on rebuild; warn on drift.
3. Add a module cache and an update/check flow with diff and explicit pinning.
4. Migrate saved scenes to include lock data (with a one-way v1 conversion:
   resolve and record).
5. Optionally add a repository index/cache; the v2 `grapevne.repo.yaml` is the
   primary listing source, with the GitHub API fallback for old repos.

**Compatibility:** scenes without a lockfile resolve as today and then gain one.
Rollback: ignore lockfile and re-resolve; warn only.

**Exit (Gate D):** rebuilding a locked project on a clean machine selects the
same commits and produces the same module graph; users can see and update pins.

### Phase 5 — Ecosystem and UX

Only after the above are stable:

- **Dashboard (#111/#255):** consume structured run events; show per-module
  status, history, logs, cancel/retry.
- **Embedded file browser (#306):** read-only repo/results navigation through
  the typed service, not renderer filesystem access.
- **Extendable inputs / key-value params (#213/#278):** schema-driven repeatable
  fields and nested editors.
- **Foreign WMS (#290):** Snakemake `handover` adapter after the execution
  adapter is mature.
- **Governance/docs (#277/#257/#97/#6/#254):** DCO/CLA decision, DPG
  registration, survey, example pipelines (kept in `grapevne-modules`).

### Phase 6 — Upstream cutover (completed 2026-12-14)

The reset was merged upstream as PR #434 (`cc3d2fd`) after the full PR checks
passed. The steps below record how the cutover was performed.

1. Freeze the development fork at the release candidate; run the full multi-OS unit,
   post-build, container and v2-repository suite.
2. Confirm the support policy (v2 only, declared platforms, Snakemake versions)
   and the release notes/changelog.
3. Sync upstream `main`; rebase or merge into a clean cutover branch; resolve
   conflicts and re-run the suite.
4. Open the upstream PR(s) from the accepted development-fork state. Prefer one curated
   reset PR or a small ordered series; do not replay the entire fork history.
5. After upstream merge, update badges/URLs and keep `legacy-pre-reset` plus the
   original tags available for recovery.

**Compatibility/rollback:** the development fork remains the working branch if
upstream review stalls. If the cutover is rejected, keep developing on the fork;
do not partially merge upstream.

**Exit (Gate E):** upstream `main` contains the accepted reset, all gates pass
from the same commit, and the development fork's `main` is synced with upstream.

## 6. Data and compatibility migration details

### 6.1 Config v1 → v2

v1 (current):

```yaml
ports:
  - ref: data
    label: Data
    namespace: upstream_data
namespace: out
params:
  threshold: 0.5
```

v2 (approved, illustrative):

```yaml
$schema: "https://grapevne.org/schema/module-config/v2.json"
schema_version: 2
grapevne:
  ports:
    - ref: data
      label: Data
      namespace: upstream_data
      optional: false
  namespace: out
params:
  threshold: 0.5
```

or a pure JSON Schema with `x-grapevne-*` annotations. The importer accepts v1;
new writes emit v2. A migration command can rewrite a module repository in place
after review. There is no indefinite dual-writer guarantee.

### 6.2 Scene and module descriptors

- v2 scenes add `schema_version` and a normalised `source` object (repo, ref,
  commit, module path, manifest version).
- The one-way converter reads the old GitHub descriptor
  (`function/args/kwargs`) and emits the v2 form; the runtime does not accept
  both indefinitely.
- Record the tool version and lockfile path in the scene.

### 6.3 Core/UI API versioning

```jsonc
// handshake (in-process API or optional worker)
{ "protocol": 2, "client": "ui/0.5.0" }
// response
{ "protocol": 2, "core": "0.5.0", "capabilities": ["schema-v2", "cancel"] }
```

If the UI and core versions are incompatible, the app shows a clear error and
falls back to read-only/legacy paths where possible. There is no Python sidecar
handshake; the core runs in the Electron main process or a Node worker.

### 6.4 Lockfile sketch

```json
{
  "lockfile_version": 1,
  "tool_version": "0.5.0",
  "schema_version": 2,
  "modules": [
    {
      "name": "Copy run",
      "repo": "kraemer-lab/grapevne-modules",
      "manifest_version": 2,
      "path": "modules/Tutorial/copy_run",
      "ref": "main",
      "commit": "<sha>",
      "module_version": "1.0.0",
      "config_sha256": "<hash>",
      "content_sha256": "<hash>"
    }
  ]
}
```

### 6.5 Settings and secret migration

`electron-store` currently persists an unversioned JSON blob (including SMTP
credentials). Migrate it once:

1. Read the old blob and map known keys into a versioned settings schema.
2. Move secrets to the OS keychain; replace stored passwords with opaque
   references.
3. Write back the new settings with `settings_version: 2`; keep a read-only
   backup for one release.
4. On downgrade, ignore unknown fields rather than crashing.

The migration must be idempotent and covered by a fixture containing a real
(old) settings file with all keys, including ones currently omitted from
persistence (TD-009).

### 6.6 Build-artifact compatibility

Generated workflows must remain runnable by the currently supported Snakemake
version throughout the migration:

- v1 input config must still produce the same `Snakefile`/`config.yaml`
  semantics (verified by golden fixtures).
- v2 output must be self-contained: no runtime `pip install`, no dependency on a
  particular `grapevne` release. A vendored/compatibility helper may be included
  in the artifact.
- The lockfile and schema version are metadata; they must never be required to
  execute a workflow outside GRAPEVNE.

## 7. Verification strategy

| Phase | Required tests |
| --- | --- |
| 0 | Golden Snakefile/config fixtures; current unit suites; baseline E2E. |
| 1 | v1/v2 round-trip; schema validation; UI form generation; module-repo fixtures; generated output comparison. |
| 2 | Adapter contract tests; v9 default/v8 fallback matrix; plugin lock resolution; container E2E; no Snakemake import guard. |
| 3 | Core TS/legacy parity; API schema tests; cancellation/timeout; process-leak checks; no Python process spawned. |
| 4 | Lockfile determinism; clean-machine rebuild; update/diff flow; scene migration. |
| 5 | Dashboard event tests; file-browser access control; foreign-WMS handover; parameter UI. |

Add migration fixtures for: a flat workflow, a multi-port module, a hierarchical
module, a grouped scene, a pinned remote module, workflow alerts, and an
env-less module.

## 8. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Schema v2 breaks existing modules | One-way importer, fixture matrix, legacy tag; do not maintain a second live writer. |
| Snakemake 9 changes CLI output/behaviour | Adapter boundary, pin together, non-blocking CI lane, keep v8 fallback. |
| `grapevne` stays dormant or is revived with a different API | Own the contract locally; vendor the minimal API; keep an optional adapter; remove runtime install. |
| Product direction changes (adjacent product/UI pivot) | Node-first core keeps the build/validation engine reusable; UI is a client. |
| Upstream `main` advances while the development fork performs the reset | Keep upstream read-only and sync at cutover; do not merge partial work; keep the cutover branch rebased. |
| Snakemake process leaks/orphans | Spawn with a supervisor, timeouts, kill-on-exit, cancellation; test process cleanup. |
| Lockfile makes the UI rigid | Allow “re-resolve” and explicit update; show drift; never silently upgrade. |
| Scope creep toward a server product | Keep local-only; document non-goals; gate Phase 5. |
| Migration stalls | Each phase shippable; Gates A–D are release criteria, not prerequisites for all work. |

## 9. Issue-to-phase map

| Issue | Phase | Notes |
| --- | --- | --- |
| #421 JSON Schema | 1 | Primary contract driver. |
| #16 config filename | 1 | Read `configfile:`; part of schema/module descriptor work. |
| #308 dangling namespaces | 1 | Make ports/optionality explicit in the schema. |
| #397 local repositories | 1 | Fix state independently; lockfile later. |
| #103 hierarchical validation | 1/2 | Requires preserving target identity through expansion. |
| fork#13 hierarchical leaf | 1/2 | Same identity mapping; execution adapter consumes resolved targets. |
| #164 docstrings on expansion | 1/3 | Preserve per-submodule metadata; UI later. |
| #399 Snakemake 7/8/9 | 2 | Drop v7; target v9 default, v8 fallback; adapter and plugin lock. |
| #388 module versioning | 1/4 | v2 repository manifest, lockfile/cache/update flow. |
| Module repository redesign | 1 | New `grapevne.repo.yaml`/`module.yaml` layout; old repos import-only. |
| #111/#255 dashboard | 5 | Needs Phase 2/3 events. |
| #306 file browser | 5 | Needs typed service and path confinement. |
| #213/#278 extendable params | 5 | Needs schema v2 widgets. |
| #290 foreign WMS | 5 | Needs execution adapter. |
| #277/#257/#97/#6/#254 | 0/5 | Governance/docs; owner and milestone now, implementation later. |

## 10. Recommended next steps

The direction is approved (Node-first core, v2 only, module repos redesignable,
0.5.0 pre-release, v9 target/v8 fallback). RFC status:

1. Support policy recorded in `AGENTS.md`/TD-071 (done; §2.1).
2. `grapevne` inventory/vendor design tracked by TD-070.
3. RFC-0001 (contract v2) — **accepted**; schemas and TS validation landed.
4. RFC-0002 (module repository v2) — **accepted**; local discovery landed.
5. RFC-0003 (Python core/CLI/service) — **superseded** by RFC-0004.
6. RFC-0004 (Node core + Snakemake CLI) — **accepted**; initial TS core landed.
7. Port the builder/model to TypeScript against golden fixtures.
8. Replace GitPython with Node Git and remove `pyrunner`/PyInstaller.
9. Implement the Snakemake CLI adapter and v9/v8 parity gate.

The initial TypeScript `core/` is in place for schema/model/repository
validation; do not add a Python application core.

**Do not start with:** Electron/React upgrades, an unadapted Snakemake v9
switch, or a database-backed dashboard. Those are downstream of the core/
execution seams.

## 11. Exit criteria for the overall migration

- One versioned module/scene/repository contract (v2) is enforced and documented;
  v1 is import-only.
- `grapevne` is not imported by application code; generated workflows do not
  install packages at runtime.
- Snakemake v9 is the default after the parity gate; v8 remains a documented
  fallback for the transition; v7 is unsupported and plugins are pinned as a set.
- The application core is TypeScript/Node and can be used headlessly; the UI is
  one client with cancellation and events.
- Python is limited to the Snakemake/conda execution runtime; no PyInstaller or
  Python application sidecar is shipped.
- Rebuilding a project on another machine reproduces the same module graph via a
  lockfile and a v2 repository manifest.
- Remote modules have explicit provenance and a consent/security story.
- The dashboard, file browser, foreign-WMS and any adjacent UI work can be built
  without touching the core contract again.
- The reset is accepted on the development fork, then merged upstream from a clean cutover
  branch after the full suite passes; the legacy baseline remains tagged.
