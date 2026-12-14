# GRAPEVNE Architecture

> Characterises the repository at upstream `main` `cc3d2fd` (2026-12-14), after
> the v2 reset merge. The pre-reset baseline is `legacy-pre-reset` (`c5ba14b`).
> For build commands and maintenance rules see [`AGENTS.md`](AGENTS.md); for known
> defects see [`TECH_DEBT.md`](TECH_DEBT.md); for the modernisation sequence see
> [`REFRESH_PLAN.md`](REFRESH_PLAN.md).

## 1. Purpose and scope

GRAPEVNE is a desktop authoring environment for **hierarchical Snakemake
workflows**. It lets a user:

1. Discover reusable modules from remote GitHub repositories or local folders.
2. Drag modules onto a graph, connect output namespaces to input ports, and
   group modules into sub-workflows.
3. Validate connections and parameter links, and inspect/override module
   configuration.
4. Build the graph into a standalone Snakemake workflow (zip download or write
   into a module repository).
5. Build and run a workflow locally, either via an embedded Snakemake call or
   the user's system shell/terminal.
6. Create new modules from a form (ports, parameters, scripts, resources, conda
   environment, command template).
7. Perform basic Git operations (status, pull/push, stage/unstage, commit,
   clone) on module repositories.

Out of scope: executing workflows on remote compute; user accounts; a hosted
service. Everything runs locally; GitHub is used only for module distribution.

### 1.1 Strategic context (2026-12-10)

- The maintainer reports **no active user base**. Compatibility is a product
  choice; a 1.0-style reset is viable. Existing modules and scenes get a
  best-effort one-way import path, not indefinite dual support.
- **Chosen direction: Node-first core reset.** The application core (schema,
  build, validate, repo, Git) moves to TypeScript/Node; the Electron/React app
  becomes one client. Python is limited to the Snakemake/conda execution runtime
  and invoked via the CLI; PyInstaller/pyrunner is removed (ADR-0007).
- **Schema/scene v2 is the only supported format.** Module repositories may be
  redesigned for v2; the old `workflows/<org>/<type>/<module>` layout is not a
  permanent contract.
- **Snakemake v9 is the target** through an execution adapter; v8 is the
  temporary fallback and v7 is unsupported. v9 is default only after parity.
- The Node-first layout keeps the platform open to a **new or adjacent
  direction** (CLI, CI, notebook, other UI shell) without committing to one
  desktop shell.
- **Development and testing run on a development fork.** Reviewed changes are
  merged into canonical upstream `kraemer-lab/GRAPEVNE`; the v2 reset is already
  merged (see `AGENTS.md` §8 and `MIGRATION_PATH.md` §0.1).

## 2. System context

```mermaid
flowchart LR
  user([User]) -->|drag/drop, configure| grapevne[GRAPEVNE desktop app]
  grapevne -->|build/zip| artifacts[Snakemake workflow]
  grapevne -->|HTTPS raw + REST| github[(GitHub module repos)]
  grapevne -->|git CLI| localrepos[(Local module repos)]
  grapevne -->|bundled micromamba| snakemake[Snakemake v9 adapter]
  snakemake -->|--use-conda| conda[(micromamba / conda envs)]
  artifacts -->|run outside app| snakemake
```

Key external contracts:

| Dependency | Used for | Coupling |
| --- | --- | --- |
| Snakemake v9.27.2 | DAG generation, linting, execution, `--list`, `--delete-all-output` | Pinned in the per-user runtime; external CLI through the execution adapter; v8 fallback, v7 unsupported. |
| GitHub raw content / REST | Module listing, config/docstring fetch, module packaging | Unauthenticated; rate-limited; `main` assumed in several places. |
| `manifest.json` in module repos | Optional fast directory listing (avoids GitHub API) | Schema is implicit; only `children/name/type` are used. |
| `electron-store` | Local settings persistence | Unversioned JSON blob under key `config`. |
| micromamba 2.10.0 | Conda/mamba-compatible runtime bundled for workflow execution | Downloaded at build time, packaged as an Electron resource; runtime environment is created online on first run. |

## 3. Component inventory

| Component | Entry point | Approx. source size | Responsibilities |
| --- | --- | --- | --- |
| `nodemapper` | `src/index.tsx` → `gui/App.tsx` | ~10.8k lines TS/TSX (excluding stories) | UI, graph editing, settings, module editor, terminal view, build orchestration via Redux middleware. |
| `electron-app` | `src/main.ts` | ~2.4k lines TS | Electron window, IPC, v2 discovery, module generator, core/Snakemake bridging, process management. |
| `core` | `core/src/` | ~2.2k lines | TypeScript/Node v2 schema/model/repository validation, remote fetch/cache, flat/composite build, lockfile, Node Git, Snakemake CLI adapter and `gvne` CLI. |
| `schema` | `schema/*.schema.json` | 4 schemas | v2 module, scene, repository and lockfile contracts. |
| `docs` | `docs/index.md` | ~85 files | Sphinx/MyST user guide and tutorials. |

There is no shared Python package metadata file at the root, no Yarn workspace,
and no root task runner. Each component is installed and tested independently.
`core` is the TypeScript/Node core for the v2 contract; the legacy Python
builder/runner packages have been removed.

## 4. Process and deployment model

### 4.1 Development topology

```mermaid
sequenceDiagram
  participant Dev
  participant NM as nodemapper webpack
  participant EA as Electron main
  participant CORE as TypeScript core
  Dev->>NM: yarn start
  Dev->>EA: yarn start
  EA->>NM: loadURL(http://localhost:5001)
  NM->>EA: IPC invoke (contextBridge)
  EA->>CORE: build/load/fetch/git call
  CORE-->>EA: result
  EA-->>NM: Promise result
```

### 4.2 Production topology

`yarn package` / `electron-forge make`:

1. `electron-app/build_deps.sh` builds `core/`, copies `api.ts`/`types.ts` into
   `nodemapper`, and builds the webpack bundle into `nodemapper/dist`.
2. `electron-forge` packages `electron-app`, copying `nodemapper/dist` into the
   app bundle via the `packageAfterCopy` hook.
3. The TypeScript core and its `schema/`/`runtime/` assets are copied into
   `app/core/` by the `packageAfterCopy` hook.
4. `node-pty` provides the integrated terminal, with a single shell process
   created at Electron startup. The workflow runtime is created per user under
   `userData/runtime` from the bundled micromamba binary; Snakemake and conda
   packages are downloaded on first run.

No Python application code, PyInstaller binary or `pyrunner` process is built.

### 4.3 IPC protocol

Renderer → preload → `ipcMain.handle(channel, handler)` → `handles.ts` →
TypeScript core or a direct Node handler.

Builder requests carry a v2 scene or module graph plus the active local
repository roots; the handler calls `coreBridge`/`core` and returns structured
results. The core resolver loads local repositories and fetches remote
repositories, resolving branch/tag refs to commits and caching under
`~/.cache/grapevne`. Build and run requests stream Snakemake stdout/stderr to
the terminal panel.

## 5. Data flows

### 5.1 Load modules

`electron-app/src/web.ts` discovers local and GitHub repositories:

1. Local: read `grapevne.repo.yaml` and each `module.yaml` from disk.
2. GitHub: fetch `grapevne.repo.yaml`, `module.yaml` and default config from
   `raw.githubusercontent.com`.
3. Return v2 descriptors with `source`, `ports`, `outputs` and config values.
4. Non-v2 repositories are skipped with a warning.

### 5.2 Build a workflow

1. UI serialises the graph via `BuilderEngine.GetSceneJSON` (`schema_version: 2`)
   and collects the active local repository roots.
2. Electron `coreBridge` calls `core.resolveRepositoryIndex`, which resolves
   every node source against local roots or fetched remote repositories. The
   resolver walks nested composite scenes so cross-repository composites work.
3. Core expands composite modules, resolves ports and values, copies module
   sources into `workflow/modules/...`, injects `grapevne_helper.py`, writes
   `config/config.yaml` + `workflow/Snakefile`, and writes
   `grapevne.lock.json` with per-module repository, ref, commit and hashes.
4. The build directory also contains `scene.json` with the original sources and
   custom parameter values.
5. Publish mode (`requireRemote`) rejects any local source, including sources
   inside composite scenes, before building.
6. Electron zips the build directory and returns base64 to the renderer.

### 5.3 Run a workflow

- **Build & Run** builds into a temporary directory, then constructs a
  `snakemake --snakefile ...` argv array.
- **Backend `builtin`**: Electron spawns the Snakemake CLI and streams
  stdout/stderr to the terminal panel.
- **Backend `system`**: the command is sent to the user's shell/terminal.
- **Download/package**: the zip is returned as base64 to the renderer.

### 5.4 New module wizard

`electron-app/src/newmodule.ts` is a direct filesystem generator:

1. Validate destination repo, project and module folder.
2. Create `config/`, `workflow/`, optional `workflow/scripts`, `resources`,
   `workflow/envs`.
3. Copy payload files, write `config/config.yaml` and `workflow/Snakefile`.
4. Convert `{params["..."]}` references into parameter aliases and generate a
   `rule all` with input/output/log/conda.
5. Optionally zip the module in memory (JSZip).

It does **not** call the Python builder; it writes a v2 `module.yaml`, config
values, and a `grapevne_helper`-based Snakefile. The wizard updates the repository
manifest and supports zip export.

### 5.5 Git operations

`core/src/git.ts` invokes the `git` CLI through `electron-app/src/coreGit.ts`.
The renderer calls `settings/github-*` channels for status checks, pull/push,
stage/unstage, commit and clone. Pull/push refuse dirty trees.

## 6. Workflow data model

### 6.1 Scene v2

```jsonc
{
  "schema_version": 2,
  "nodes": [
    {
      "id": "n0",
      "type": "source",
      "name": "Touch",
      "source": {
        "type": "github",
        "repo": "kraemer-lab/grapevne-modules",
        "manifest_version": 2,
        "path": "modules/Tutorial/touch",
        "ref": { "kind": "branch", "value": "main" }
      },
      "config": { "output": "results/out/touched.txt" },
      "position": { "x": 0, "y": 0 }
    }
  ],
  "edges": [],
  "groups": []
}
```

The renderer adds `x-ui` only for presentation metadata (positions, styles,
selection/parent state) so scenes round-trip without changing semantics.

### 6.2 Namespace/port linking

- Every module has an output `namespace` (usually its wrangled rule name).
- Input ports have a `ref`, `label`, and a `namespace` pointing at the upstream
  producer. Equal namespaces mean "connected".
- A connector with a **string** first element means "connect this module's whole
  output to all inputs of the target" (the builder replaces `node_to.ports`
  with `get_port_spec(namespace)`).
- A connector with a **dict** first element maps named target ports to source
  modules.
- A build with `partial_build=True` silently drops connectors whose endpoints
  are missing; otherwise it raises.
- Orphan inputs are exposed as new ports on a composite module; orphan outputs
  determine the composite module's namespace.

### 6.3 Generated artifacts

```text
build/
├── config/config.yaml
├── README.md
├── environment.yaml
├── run.sh / run.ps1 / run.cmd
├── grapevne.json
├── grapevne.lock.json
├── scene.json
└── workflow/
    ├── Snakefile
    ├── grapevne_helper.py
    └── modules/                    # copied module sources
        └── <rule>/
```

`grapevne_helper.py` is a small dependency-free boundary helper. It never installs
packages or accesses the network. Export archives include run scripts and a
pinned Snakemake environment file; the runtime itself is external.

### 6.4 Workflow parameters and bindings

A v2 scene may define workflow parameters under `parameters`. Module parameters
can bind to one of these values using `:key` metadata:

```yaml
input: results/in/data.csv
":input":
  param: input_path
```

`parameters` entries carry a type, default, description and optional choices.
`resolveWorkflowParameters` resolves workflow-parameter bindings and strips all
`:key` metadata before the generated workflow config is written. Workflow parameters are edited from the builder
header and exported with the scene.

### 6.5 Builder workspace tabs

The builder keeps a root workflow tab and opens composite modules as additional
scene tabs. Double-clicking a composite node (or using **Open module**) loads the
module's `module.yaml: scene` through `builder/get-module-scene`. Local composite
tabs are editable and can be written back with **Save module**; modules from
GitHub remain read-only until **Fork module** copies them into a local v2
repository and makes the tab editable. Building still happens from the root
workflow and flattens composite modules in the core. Composite scenes may use
modules from other local or online repositories. Workflow parameters are
inherited by nested scenes, so an inner parameter can bind to a root workflow
parameter.

The Node Inspector is schema-driven when a module provides `params.schema`:
enums, booleans, files and folders are rendered with the appropriate control and
required fields are marked.

## 7. Security and trust boundaries

| Boundary | Current posture | Risk |
| --- | --- | --- |
| Remote module code | Any GitHub repo can be configured; Snakefiles/scripts are downloaded and executed as part of workflows | Expected for the product, but there is no provenance/signature or warning. |
| Electron renderer | `nodeIntegration: false`; context isolation enabled; packaged builds receive a restrictive CSP; sandbox hardening remains a follow-up | Renderer no longer has direct Node privileges. See `TD-042`. |
| Generated workflow | Values from settings are interpolated into Python source | Quote/newline injection and malformed Snakefiles. See `TD-002`/`TD-003`. |
| Secrets | Workflow email-alert credentials were removed with the alerts feature; environment variables are still stored in user settings | Avoid putting secrets in workflow environment variables. |
| Process execution | `shell=True` with concatenated arguments in `system` mode and terminal wrappers | Command injection / breakage on spaces and metacharacters. See `TD-023`. |
| Filesystem | Build path comes from the UI and is recursively deleted before writing | Accidental data loss. See `TD-001`. |
| HTTP | `requests`/axios calls have no explicit timeouts; GitHub unauthenticated | Hangs and rate limiting. See `TD-028`. |

## 8. Build and packaging pipeline

```mermaid
flowchart LR
  subgraph TS
    C[core tsc + schema/runtime] --> G[app/core assets]
    A[electron-app tsc] --> E[Electron bundle]
    N[nodemapper webpack] --> W[dist/bundle.js]
  end
  G --> E
  W --> E
  E --> F[electron-forge package/make]
  F --> M[zip / dmg / deb / rpm / exe]
```

- `electron-app/build_deps.sh` builds `core/`, copies `api.ts`/`types.ts` into
  `nodemapper`, and builds the webpack bundle.
- `forge.config.ts` copies `nodemapper/dist`, strips node-pty `node_gyp_bins`,
  and configures GitHub draft publishing.
- `micromamba` is bundled and used to create a pinned Snakemake v9 environment
  under `userData`; the app does not bundle a Python application sidecar or
  PyInstaller binary.
- macOS signing/notarisation is conditional on repository secrets.

## 9. Testing strategy (as found)

| Layer | Location | Coverage / characteristics |
| --- | --- | --- |
| Electron unit | `electron-app/src/*.test.ts` | 12 tests: docstring/config parsing, new-module generation. |
| Renderer unit | `nodemapper/src/**/*.test.tsx` | 11 tests: app render, dropdown, scene serialisation/import, node validation, settings persistence, folder state. |
| End-to-end | `electron-app/postbuild_tests/smoke.test.ts` | Packaged Selenium test: remote list, build, multi-module run, scene round-trip. |
| Lint/quality | Ruff, ESLint, Prettier, madge | Ruff is real; electron-app ESLint is a no-op; madge is a no-op. |
| CI | `.github/workflows/` | Component jobs on PRs; post-build checks on PRs; nightly multi-OS builds; publish on `v*` tags. |

There are no coverage thresholds or formal contract tests for the IPC protocol.

## 10. Architectural assessment

### Strengths

- Clear separation of concerns at the package level: UI, shell, build logic, run
  logic. The generated-workflow concept is simple and inspectable.
- The module/namespace/port model is expressive enough for hierarchical
  composition and has meaningful unit tests.
- Strong end-to-end coverage on the packaged app, including multiple operating
  systems and container workflows.
- Build and release automation is comprehensive (native installers, signing,
  notarisation, nightly builds).

### Weaknesses

1. **Implicit contracts.** The IPC protocol and generated config schema are not
   formally versioned; keep scene/repository schemas authoritative.
2. **Duplicated graph logic.** `NodeMapEngine` and the core still contain
   overlapping serialisation/validation paths.
3. **Weak quality gates.** Electron ESLint and madge are effectively disabled;
   nodemapper has no strict standalone typecheck.
4. **Destructive operations need care.** Build output paths are user-selected;
   guard against deleting source repositories.
5. **Version/release drift.** Package metadata and tags must be aligned before a
   release cut.
6. **Operational assumptions.** GitHub API rate limits and external
   Snakemake/conda availability must be documented and surfaced.
7. **Legacy policy is now implemented.** The TypeScript/v2 path is the only
   application path; Python is external execution only.

### Planned architectural direction

The upstream issue backlog (#421 JSON Schema, #399 Snakemake 7/8/9, #388 module
versioning, #111/#255 monitoring, #290 foreign WMS) cannot be addressed cleanly
inside the current seams. The proposed response is: a versioned JSON Schema
contract, a **TypeScript/Node core** instead of the Python/PyInstaller sidecar,
a Snakemake **CLI adapter**, and a project lockfile for reproducible module
revisions. The reset targets **Snakemake v9** with v8 as a temporary fallback;
v7 is unsupported.

Because there is no active user base and `grapevne` is dormant, the migration
**adopts a Node-first core reset**: port the application core to TypeScript,
make the desktop UI one client, and keep Python only as the Snakemake/conda
execution runtime. v2 is the only supported format, and module repositories may
be redesigned for it. That keeps the option of an adjacent direction
(CI/notebook/web) open and removes the dependency on a single unmaintained
Python package and on PyInstaller. See [`MIGRATION_PATH.md`](MIGRATION_PATH.md)
for the target layout, compatibility rules and phased path.

**Implementation status (2026-12-10):** the v2 JSON Schemas and the initial
TypeScript/Node `core/` are in place: schema/model/repository validation, flat
and composite scene build, lockfile, Node Git, Snakemake CLI adapter and `gvne`
CLI (33 tests). The Electron main process now discovers local and remote v2 repositories,
serialises the builder graph to a v2 scene, builds it through the core, writes
lockfiles, runs it through the Snakemake CLI adapter, and saves/loads v2 scenes;
Git settings use Node Git. Remote v2 discovery/fetch/cache uses
`kraemer-lab/grapevne-modules`. The PyInstaller/Python application sidecar has
been removed; v1 formats are unsupported (ADR-0009). The default repository now
contains native-v2 HelloWorld, TutorialBuilder and Dengue DTA/HyPhy content,
including module target rules and runnable export bundles.

## 11. Glossary

| Term | Meaning |
| --- | --- |
| **Module** | A reusable Snakemake workflow fragment with config, workflow (Snakefile), optional envs/scripts/resources. |
| **Source** | A module with no input ports. |
| **Terminal module** | A module with no output connections (leaf). |
| **Composite module** | A module built from other modules, exposing orphan ports. |
| **Namespace** | Name of a producer's output; inputs point at it. |
| **Port** | Named input with `ref`, `label`, `namespace` and optional `mapping`. |
| **Connector** | Builder-only node that maps upstream outputs to downstream inputs. |
| **Wrangling** | Sanitising/unique-ifying rule names. |
| **Pyrunner** | Retired PyInstaller Python sidecar; no longer built or shipped. |
| **Vneyard** | Retired v1 module repository; not supported. |
| **GRAPEVNE modules** | Default v2 GitHub module repository (`kraemer-lab/grapevne-modules`). |
