# AGENTS.md — Working in the GRAPEVNE repository

> Review baseline: commit `c5ba14b` (`v0.3.1-160-gc5ba14b`, 2026-01-15).
> Review date: 2026-12-10.
> This file is the entry point for maintainers and coding agents. Read it before
> changing code. Detailed records live in:
>
> - [`ARCHITECTURE.md`](ARCHITECTURE.md) — how the system is put together.
> - [`TECH_DEBT.md`](TECH_DEBT.md) — known bugs, risks and quality issues (IDs `TD-xxx`).
> - [`REFRESH_PLAN.md`](REFRESH_PLAN.md) — staged plan for modernising the repository.
> - [`MIGRATION_PATH.md`](MIGRATION_PATH.md) — broader architectural changes and compatibility-aware migration path.
> - [`rfc/`](rfc/README.md) — contract v2, module repository v2 and core/CLI RFCs.
> - [`adr/`](adr/README.md) — accepted architecture decision records.

## 1. What this repository is

GRAPEVNE (**Gr**aphical **A**nalytical **P**ipelin**e** De*v*elopme*n*t
*E*nvironment) is a desktop application for composing, validating and running
[Snakemake](https://snakemake.github.io/) workflows from reusable **modules**.
Users drag modules onto a canvas, connect output/input namespaces, and export a
runnable workflow (or a new composite module) as a zip archive.

The repository contains the v2 Electron application and the headless TypeScript
core. It is **not** managed by a root workspace.

| Path | Language | Role |
| --- | --- | --- |
| `nodemapper/` | TypeScript / React 19 / Redux Toolkit / React Flow | The renderer UI (builder canvas, settings, module editor, terminal). |
| `electron-app/` | TypeScript / Electron 44 | Desktop shell, IPC handlers, local/GitHub v2 discovery, new-module generator, core bridge and Snakemake launcher. |
| `core/` | TypeScript / Node | Node-first v2 core: schema/model/repository validation, build, lockfile, Git, Snakemake CLI adapter and `gvne` CLI. |
| `schema/` | JSON Schema | v2 contract sources for modules, scenes, repositories and lockfiles. |
| `runtime/` | Python helper | Tiny generated-workflow boundary helper; no runtime package installs. |
| `examples/v2-repo/` | YAML / Snakemake | In-repo v2 reference modules and scenes for development/tests. |
| `docs/` | Markdown / Sphinx | User and developer documentation, published on Read the Docs. |

Runtime dependencies that are **not** tracked in this repository:

- `snakemake` v9 is the execution engine. It is installed into a per-user
  runtime environment pinned by `electron-app/src/runtime.ts`; no Python
  application package is shipped.
- `micromamba` is downloaded at build time by
  `electron-app/scripts/fetch-micromamba.mjs`, bundled as an Electron
  `extraResource`, and used to create the Snakemake environment on first run.
  The micromamba release and Snakemake version are pinned. First run therefore
  needs network access to conda-forge/bioconda.
- GitHub's raw-content and REST APIs, plus the default v2 module repository
  [`kraemer-lab/grapevne-modules`](https://github.com/kraemer-lab/grapevne-modules).

### Upstream and development status

- Canonical upstream: `kraemer-lab/GRAPEVNE`. Active reset development happens
  on a separate development fork; fork URLs are intentionally not hardcoded in
  application code, docs or release artifacts.
- Upstream `main` is at `c5ba14b` (2026-01-15). The development fork carries the
  v2 reset and is ahead of upstream until the cutover PR is accepted.
- **Development and testing happen on the development fork.** Upstream is
  read-only and frozen until the complete reset is accepted.
- Upstream has **22 open issues and 15 open PRs**, mostly unlabelled and
  unreviewed. The V1 Launch EPIC (`#291`) is still open with unchecked P0 items
  (#16, #103, #164, #308).
- The development fork has two open issues (#6, #13) and no open pull requests.
- The release tag is still `v0.3.1` while package metadata is now `0.5.0`; the
  `v0.5.0` tag is pending the upstream cutover.
- See `TECH_DEBT.md` §“Upstream backlog alignment” for the item-by-item map,
  and `MIGRATION_PATH.md` for the architectural response.

### Product and compatibility context

As of this review the maintainer reports **no active user base** for the
platform. Compatibility is therefore a product choice rather than a technical
constraint: breaking changes are allowed if they are documented and accompanied
by a one-way importer for existing modules/scenes. There is no need to maintain
two live formats or two execution paths indefinitely.

**Chosen direction (2026-12-10):** a **Node-first core reset** — the
application core (schema/build/validate/repo/Git) moves to TypeScript/Node, with
the Electron/React app as one client. **Python is limited to the Snakemake/conda
execution runtime** and is invoked via the CLI; PyInstaller and the Python
application sidecar are removed (ADR-0007). **Schema/scene v2 is the only
supported format**; v1 is unsupported (ADR-0009). **Module repositories may be redesigned**
for v2; the old layout is not a permanent contract.

The former `grapevne` PyPI dependency and the legacy Python builder/runner have
been removed from the application path. The v2 core owns the contract locally.

## 2. Repository map

```
.
├── build.sh                  # full build (delegates to electron-app/build.sh)
├── run.sh                    # launch packaged app via electron-app/run.sh
├── core/                     # TypeScript/Node v2 core + tests
│   └── src/                  # schema/model/repository/build/lock/remote/git/execute/cli
├── runtime/                  # generated-workflow helper (grapevne_helper.py)
├── examples/v2-repo/         # tracked local v2 reference modules/scenes
├── schema/                   # v2 JSON Schema sources
├── adr/                      # accepted architecture decisions
├── rfc/                      # accepted design proposals
├── electron-app/
│   ├── src/main.ts           # Electron main process / IPC registration
│   ├── src/handles.ts        # IPC handler implementations
│   ├── src/web.ts            # local/GitHub v2 module discovery
│   ├── src/newmodule.ts      # module wizard generator
│   ├── src/coreBridge.ts     # core build/run/remote bridge
│   ├── src/coreGit.ts        # Node Git bridge
│   ├── src/api.ts, preload.ts, main.ts  # IPC contract
│   └── forge.config.ts       # electron-forge packaging/publishing
├── nodemapper/
│   └── src/
│       ├── gui/              # screens, builder, settings, module editor
│       ├── redux/            # store, actions, reducers, middleware
│       ├── NodeMap/scene/    # graph engine (connect, serialise, scene I/O)
│       └── api.ts, types.ts  # GENERATED COPIES from electron-app
├── docs/                     # Sphinx sources
└── .github/workflows/        # reusable CI + nightly/publish pipelines
```

## 3. Runtime architecture in one page

```text
┌──────────────────────────── Renderer (nodemapper, React) ───────────────────────────┐
│ Redux store + middleware       window.builderAPI / settingsAPI / displayAPI ...       │
└──────────────────────────────────────────┬──────────────────────────────────────────┘
                                           │ contextBridge (preload.ts)
                                           ▼
┌──────────────────────────── Electron main (electron-app) ───────────────────────────┐
│ main.ts ──► handles.ts ──► web.ts (local/GitHub v2 discovery)                       │
│                       ├──► newmodule.ts (module wizard)                             │
│                       ├──► coreGit.ts (Node Git)                                    │
│                       ├──► coreBridge.ts ──► core/ (build, remote cache, lockfile)   │
│                       └──► node-pty terminal (shared shell)                         │
└──────────────────────────────────────────┬──────────────────────────────────────────┘
                                           │ TypeScript core / Snakemake CLI
                                           ▼
                    core/ + snakemake + conda/mamba + shell
```

**V2-only application path.** Local and remote v2 repositories use the
TypeScript `core/` for discovery, build, remote fetch/cache, lockfile and scene
handling. A workflow may combine modules from multiple repositories; the core
resolver walks composite scenes and resolves local roots plus remote refs.
**Publish workflow** is online-only and rejects local sources before building.
Build-and-run uses the Snakemake CLI adapter. No Python application packages or
PyInstaller sidecar are shipped.

**IPC protocol.** Renderer APIs are typed in `electron-app/src/api.ts` and
exposed through `preload.ts`. Builder/build/run/Git/display handlers are
implemented in TypeScript. There is no Python application sidecar or
PyInstaller binary.

**Two Snakemake launch modes.**

- `builtin` (default): the Electron main process spawns the `snakemake` CLI and
  streams stdout/stderr into the terminal panel.
- `system`: sends the command to the user's shell/terminal.

**Workflow export.** The core serialises the scene into `config/config.yaml` and
`workflow/Snakefile`, copies module sources into `workflow/modules/...`, injects
`grapevne_helper.py`, and writes `grapevne.lock.json`. Export archives also
include a README, `environment.yaml`, `run.sh`, `run.ps1`, `run.cmd`,
`grapevne.json` and `scene.json`. Electron zips the result for download.

## 4. Build, run and test

### Prerequisites

- Node.js 24 LTS and Yarn 4.19.0 (managed by `corepack`; version pinned by
  each component’s `packageManager` field).
- The bundled micromamba runtime; first run creates the pinned Snakemake
  environment under the Electron `userData` directory.
- macOS M-series builds additionally need `pkg-config pixman cairo glib pango`
  for `canvas`/`node-pty` native builds.

### Commands

```bash
# Full application build → electron-app/out/
./build.sh

# Launch the packaged build
./run.sh

# Development with hot reload (two terminals)
cd nodemapper   && yarn start     # webpack dev server on :5001
cd electron-app && yarn start     # Electron connects to :5001

# Local v2 development repository (appended to the repository list on startup)
export GRAPEVNE_DEV_REPO="$PWD/examples/v2-repo"
cd electron-app && yarn start

# TypeScript components (from each component directory)
cd core         && ./run_tests.sh   # yarn install, typecheck, node:test
cd nodemapper   && yarn lint && yarn test && yarn build
cd electron-app && yarn lint && yarn test && yarn build

# End-to-end (packaged app + webdriver; heavy)
cd electron-app && ./run_postbuild_tests.sh
```

### Verified baseline (2026-12-10)

| Check | Result |
| --- | --- |
| `core`: `yarn typecheck` | passed |
| `core`: `yarn test` | 33 passed |
| `snakemake`: v9 CI | lint + flat/composite runs passed |
| `nodemapper`: `yarn lint` | 0 errors, 44 warnings |
| `nodemapper`: `yarn test` | 11 passed (7 suites) |
| `nodemapper`: `yarn build` | webpack compiled successfully |
| `nodemapper`: `yarn typecheck` | passed (non-strict, `skipLibCheck`) |
| `nodemapper`: `yarn madge` | 120 files, no circular dependencies |
| `electron-app`: `yarn test` | 6 passed |
| `electron-app`: `yarn build` | passed |
| `electron-app`: `yarn typecheck` | passed |
| `electron-app`: `yarn lint` | passed (0 errors, 27 warnings) |
| `core`/`electron-app`/`nodemapper`: high/critical audit | clean |
| `electron-app`: packaged build | passed (`./build.sh`) |
| GitHub Actions: post-build checks | passed on Ubuntu, macOS and Windows (`main`) |
| `kraemer-lab/grapevne-modules`: validate | passed; Hello/Tutorial/Dengue scenes build and dry-run |
| Dengue DTA public run | passed: 105 steps, 48 minutes, public GenBank + synthetic GISAID fixture |
| `electron-app`: post-build smoke | passed (13 tests: runnable archive, local/remote/mixed builds, publish validation, runtime, composite scene, store persistence) |


### Test-layout gotchas

- `electron-app/postbuild_tests` are Selenium end-to-end tests against a
  packaged app; they are ordered and stateful, run with `--runInBand`, and are
  not part of normal unit-test runs.
- `electron-app` Jest emits `TS151002` warnings because `tsconfig.json` uses
  Node16 module resolution without `isolatedModules`.

## 5. Where to change what

| Change | Start here |
| --- | --- |
| v2 contract/schema | `schema/` |
| TypeScript core model/validation | `core/src/` |
| Scene → Snakefile/config build | `core/src/build.ts`, `core/src/expand.ts` |
| Ports/namespaces resolution | `core/src/model.ts`, `core/src/module-utils.ts`, `nodemapper/src/NodeMap` |
| Remote module fetch/cache | `core/src/remote.ts`, `electron-app/src/web.ts` |
| Snakemake invocation / DAG / lint / targets | `core/src/execute.ts`, `electron-app/src/coreBridge.ts` |
| Workflow-parameter resolution | `core/src/workflow-parameters.ts` |
| Workflow parameter editor | `nodemapper/src/gui/Builder/components/WorkflowParametersDialog.tsx` |
| Existing-module editing | `electron-app/src/newmodule.ts`, `nodemapper/src/gui/ModuleEditor` |
| Remote composite fork | `electron-app/src/coreBridge.ts`, `nodemapper/src/redux/middleware/builder.ts` |
| Builder scene tabs / composite preview | `nodemapper/src/redux/reducers/builder.ts`, `nodemapper/src/gui/Builder/components/BuilderTabs.tsx` |
| Shared UI primitives / theme | `nodemapper/src/components/layout`, `nodemapper/src/gui/theme.ts` |
| Bundled runtime / micromamba / shims | `electron-app/src/runtime.ts`, `electron-app/scripts/fetch-micromamba.mjs` |
| Git pull/push/stage/commit UI | `core/src/git.ts`, `electron-app/src/coreGit.ts`, settings UI |
| IPC channel list and process launching | `electron-app/src/main.ts`, `preload.ts`, `handles.ts`, `coreBridge.ts` |
| Module discovery / manifests / GitHub API | `electron-app/src/web.ts` |
| New module wizard / conda search | `electron-app/src/newmodule.ts` |
| Builder canvas, node info, settings UI | `nodemapper/src/gui/` |
| Graph expansion/serialisation logic | `nodemapper/src/NodeMap/scene/NodeMapEngine.tsx` |
| Middleware side effects / build orchestration | `nodemapper/src/redux/middleware/` |

### Generated / duplicated files

`electron-app/build_deps.sh` copies `src/api.ts` and `src/types.ts` into
`nodemapper/src/` on every build. **Edit the `electron-app` versions**, not the
`nodemapper` copies. The copies are currently tracked in git and are byte-for-byte
identical (`TD-019`).

## 6. Conventions

- **TypeScript/React**: Prettier (100 cols, single quotes, trailing commas,
  organize imports). Functional React components + hooks. Redux actions are
  `domain/verb` strings; middleware performs side effects.
- **Commits/PRs**: Conventional-ish commit subjects are used; feature branches
  are merged via PR into `main`. Keep version bumps in a dedicated PR.
- **Compatibility**: no active user base means breaking changes are acceptable,
  but they must be recorded in `MIGRATION_PATH.md`/`TECH_DEBT.md`. **v2 is the only
  supported format.** There is no v1 importer and no dual-format or dual-runtime
  path.
- **Python boundary**: do not add Python application logic. The application core
  is TypeScript/Node; Python is limited to the external Snakemake/conda
  execution runtime. The legacy builder/runner packages have been removed.
- **Docs**: MyST Markdown under `docs/`, Sphinx book theme. Update user docs
  when UI behaviour changes.
- **Pre-commit** (`.pre-commit-config.yaml`): whitespace/EOF/YAML checks, Ruff,
  Ruff format, reorder-python-imports. It does **not** cover TypeScript.
- **No root workspace**: run installs and tests inside each component directory.
  If you add automation, prefer a root script that delegates rather than a new
  package manager workspace without a migration plan.

## 7. Known traps (read before editing)

1. **Core builds overwrite output.** The v2 core writes directly into the chosen
   output directory. Guard user-selected output paths and avoid deleting source
   repositories.
2. **The runtime helper is dependency-free.** `runtime/grapevne_helper.py` must not
   install packages or access the network; it is copied into generated
   workflows.
3. **No Python application path.** The Electron app no longer bundles PyInstaller,
   `pyrunner`, `builder` or `runner`. Python is only the external
   Snakemake/conda execution runtime.
4. **The workflow runtime is per-user and online-first.** `runtime.ts` copies
   micromamba into `userData/runtime`, creates the pinned Snakemake environment
   and writes conda/activation shims. Do not write this state into the packaged
   resources or commit downloaded micromamba binaries. Bump `RUNTIME_VERSION`
   when the pinned environment changes.
5. **The embedded terminal is isolated.** `electron-app/src/main.ts` lazily
   spawns `/bin/sh` (or `powershell.exe -NoLogo -NoProfile`) instead of the
   user's interactive `$SHELL`; do not revert this or rc files can attach tmux
   and pollute the user's sessions. Clear xterm locally, never by writing
   `clear` to the PTY. Clean up the PTY subscription before killing it on quit.
6. **The UI is a web bundle inside Electron.** `index.html` is built by webpack
   and copied into the Electron app by an electron-forge hook. If you change
   `nodemapper` output paths, update `forge.config.ts`.
7. **Platform-sensitive code is everywhere** (PowerShell, Git Bash, AppleScript,
   `x-terminal-emulator`, path separators, `osascript`). Test macOS, Linux and
   Windows changes explicitly; post-build tests are the real gate.
8. **Remote refs resolve to commits.** Builds resolve branch/tag refs through the
   GitHub API before caching. Keep tests on pinned commits to avoid rate limits;
   set `GRAPEVNE_GITHUB_TOKEN` for users who need higher limits.
9. **Generated files.** Do not commit `dist/`, `out/`, `node_modules/`, `.venv/`,
   coverage output, `.yarn/install-state.gz` or Yarn release binaries.
10. **The module-repository layout is v2.** Do not add features that hard-code
   `workflows/<org>/<type>/<module>` or assume the old `config/config.yaml`
   layout; use `grapevne.repo.yaml`/`module.yaml`.

## 8. Safe change protocol

1. Reproduce the issue and identify the owning component from §5.
2. Add a failing regression test where feasible (TypeScript unit test; E2E only
   for cross-process behaviour).
3. Make the smallest change consistent with surrounding style.
4. Run the component checks in §4.
5. Update `TECH_DEBT.md` (status/ID) and user docs if behaviour changed.
6. Do not commit `dist/`, `out/`, `node_modules/`, `.venv/`, coverage output or
   `.yarn/install-state.gz`.

### Git and branch policy

- **Canonical upstream (`kraemer-lab/GRAPEVNE`) is read-only/frozen.** Do not
  push or open/merge upstream PRs until the complete reset is accepted.
- **Active development happens on a separate development fork.** Feature
  branches live there and merge into its `main`; nothing is pushed upstream
  during the reset.
- Use the development fork's `main` as the single integration branch. Do not use
  a long-lived `next` branch unless the team explicitly agrees.
- Before the first reset merge, tag `c5ba14b` as `legacy-pre-reset` (or similar)
  and keep the old release artifacts/tags recoverable.
- Upstream bot PRs are not merged during the reset. Cherry-pick a security fix
  only if the reset needs it.
- At cutover: freeze the development fork, sync upstream, resolve on a clean
  cutover branch, run the full multi-OS suite, then open the upstream PR(s) from
  the accepted state. Do not replay the whole fork history.
- Release/publish tags during the reset are cut from the development fork, not
  upstream.

## 9. Release process (current)

1. Bump versions **consistently** in:
   - `electron-app/package.json`
   - `nodemapper/package.json`
   - `core/package.json`
2. Merge a PR such as “Make version 0.5.0” into `main`. `0.5.0` is the reset
   pre-release; do not use `1.0.0` until the reset has been validated.
3. Tag the exact commit and push tags:
   ```bash
   git tag v0.5.0
   git push --tags
   ```
4. The `Publish` workflow (`v*` tags) builds Ubuntu/Windows/macOS, runs
   post-build tests, signs/notarises macOS and creates a **draft** GitHub
   release. Publish it manually after smoke-testing the artifacts.

During the reset, cut release/publish tags from the development fork; do not
create upstream releases. The upstream release/cutover happens only after the full reset is
accepted and merged upstream.

The latest tag is `v0.3.1`; package metadata is `0.5.0`, so the repository is
past the last release with no matching tag. The `v0.5.0` tag is deliberately
deferred until the relaunch gate and upstream cutover pass.
Upstream `main` is also static as of this review; if the fork must carry fixes,
record the divergence in the release notes and keep patches small enough to
upstream later.

## 10. Useful facts

- Default module repository: `kraemer-lab/grapevne-modules` (set in
  `nodemapper/src/redux/reducers/settings.ts`). It uses the v2 repository layout
  and now includes HelloWorld, TutorialBuilder, Dengue DTA and Dengue HyPhy
  content. The legacy `kraemer-lab/vneyard` repository and v1 formats are
  unsupported; the Dengue content is a native v2 port.
- Default Snakemake args: `--cores 1 --use-conda` (same file).
- Remote v2 modules are cached under `~/.cache/grapevne/repos` (override with
  `GRAPEVNE_CACHE_DIR`); branch/tag refs resolve to a commit before download.
  Set `GRAPEVNE_GITHUB_TOKEN` for higher GitHub API limits.
- The workflow runtime lives under the Electron `userData` directory
  (`runtime/`), with the micromamba environment at `runtime/envs/gvne`. It is
  created on first Build & Run or from Settings → Workflow runtime. Bump
  `RUNTIME_VERSION` when the pinned Snakemake/micromamba environment changes.
- User settings are persisted with `electron-store` under the key `config`
  (`electron-app/src/handles.ts`).
- Release artifacts are produced by electron-forge makers (zip, Squirrel, deb,
  rpm, dmg).
- User docs: <https://grapevne.readthedocs.io>.

## 11. First steps for a new maintainer

1. Read `ARCHITECTURE.md` §4–§8 (data flow and contracts).
2. Run the core, nodemapper and electron-app checks from §4.
3. Build the app (`./build.sh`) and run the quickstart workflow from the user
   docs against the packaged build.
4. Work from the development fork, not upstream; read §8 “Git and branch
   policy” before opening a PR.
5. Pick up `REFRESH_PLAN.md` Stage 0 tasks before attempting feature work.
6. Read `MIGRATION_PATH.md` before proposing any change to the config schema,
   IPC protocol, execution backend or module versioning.
7. When in doubt, prefer adding a regression test and a `TECH_DEBT.md` entry
   over a speculative refactor.
