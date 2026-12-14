# Changelog

## 0.5.0 (2026-12-14)

GRAPEVNE 0.5.0 is the v2 reset. It replaces the Python application sidecar with
a TypeScript/Node core and makes schema/scene v2 the only supported contract.
This is a pre-1.0 release and intentionally breaks v1 compatibility.

### Added in the final build

- Module source update UX: remote modules can be pinned to their resolved
  commit, and commit-pinned modules can be checked against `main` and updated.
- Builder run monitor: the status bar now shows run state, current job, step
  progress, elapsed time and the last error.
- Exported workflows now bootstrap a local conda/mamba environment with the
  pinned Snakemake version instead of using an arbitrary `snakemake` on `PATH`.

### Highlights

- **Node-first core.** `core/` now owns schema/model/repository validation,
  flat and composite build, lockfiles, remote fetch/cache, Node Git and the
  `gvne` CLI. The Electron main process calls the core directly.
- **V2 contract only.** Modules, scenes, repositories and lockfiles use the v2
  schemas in `schema/`. v1 scenes, modules and repositories are rejected;
  there is no v1 importer or dual-format runtime.
- **Multi-repository workflows.** Workflows can combine modules from local
  repositories and multiple GitHub repositories. Composite scenes resolve
  across repositories, and lockfiles record repository, ref, commit and hashes.
- **Runnable export bundles.** Exports include `config/config.yaml`,
  `workflow/Snakefile`, module sources, `grapevne_helper.py`,
  `grapevne.lock.json`, README, `environment.yaml`, `grapevne.json`,
  `scene.json` and `run.sh`/`run.ps1`/`run.cmd`.
- **Desktop builder.** The React/Redux/React Flow renderer supports v2 local and
  remote discovery, composite scene tabs and preview, module editing, workflow
  parameters, Git operations and an embedded terminal.
- **Execution runtime.** Electron bundles a pinned micromamba binary and creates
  a pinned Snakemake v9/conda environment on first use. Python is used only for
  the external Snakemake/conda runtime.
- **Reference content.** The default module repository is now
  [`kraemer-lab/grapevne-modules`](https://github.com/kraemer-lab/grapevne-modules),
  with HelloWorld, TutorialBuilder, Dengue DTA and Dengue HyPhy v2 modules and
  scenes.

### Breaking changes

- v1 `.json` scenes, v1 module folders and the legacy `vneyard` layout are no
  longer supported. Keep an older application build if you need the legacy
  format.
- The PyInstaller/Python application sidecar, `pyrunner`, and the legacy
  `builder`/`runner` runtime path have been removed from the shipped app.
- The runtime helper is now `grapevne_helper.py`; the old `gvne_helper.py`
  shim has been removed. The helper remains dependency-free and must not
  install packages or access the network.
- Local builds write directly into the selected output directory; choose an
  empty or disposable output path.

### Validation

- `core`: typecheck and 35 tests pass.
- `nodemapper`: lint (0 errors), 12 tests, typecheck, build and madge pass.
- `electron-app`: 6 unit tests, build, typecheck and lint pass.
- Packaged smoke suite: 14 tests covering runnable export bundles, local,
  remote and mixed builds, publish validation, runtime setup, composite scenes,
  store persistence and remote module source resolution.
- GitHub Actions: main CI and post-build checks pass on Ubuntu, macOS and
  Windows. A dedicated exported-workflow bootstrap job creates a real
  conda/mamba environment and runs the generated master Snakefile.
- Content CI: Hello, Tutorial and Dengue scenes validated and dry-run.
- Public-data Dengue DTA run: 105 Snakemake steps, approximately 48 minutes,
  using public GenBank data plus a synthetic GISAID-format fixture.

### Known limitations

- macOS release binaries are not published for 0.5.0. macOS remains covered by
  the CI test matrix, but macOS users should build from source; the resulting
  development build is not signed or notarized for distribution.
- Real GISAID data is not distributed. The DTA scene uses a synthetic
  GISAID-format fixture for validation; a real GISAID run remains a follow-up
  verification item.
- The Dengue HyPhy scene is validated, built and dry-run; a full HyPhy
  execution is deferred.
- The module-repository CI now checks out `kraemer-lab/GRAPEVNE@main`; scene
  validation runs on every module-repository push and pull request.

### Upgrade notes

- Install Node.js 24 LTS and Yarn 4.19.0 when building from source.
- The first Build & Run (or **Settings → Workflow runtime**) needs network
  access to conda-forge/bioconda to create the pinned Snakemake environment.
- Existing v1 repositories must be converted to v2 before use. The v1 importer
  is not part of this release.

The v2 reset was merged upstream on 2026-12-14. The `v0.5.0` release was
published on 2026-12-14 with Linux and Windows artifacts; macOS builds from
source as described above.
