# GRAPEVNE

![image](./docs/images/banner_white_background.png)

[![GRAPEVNE](https://github.com/kraemer-lab/GRAPEVNE/actions/workflows/GRAPEVNE.yml/badge.svg)](https://github.com/kraemer-lab/GRAPEVNE/actions/workflows/GRAPEVNE.yml) [![Documentation Status](https://readthedocs.org/projects/grapevne/badge/?version=latest)](https://grapevne.readthedocs.io/en/latest/?badge=latest)

Graphical Analytical Pipeline Development Environment - an interactive environment for building and validating data processing workflows,
built around the [Snakemake](https://snakemake.github.io/) workflow manager.

**Documentation**: [ReadTheDocs](https://GRAPEVNE.readthedocs.io)

## Quick start

Download GRAPEVNE for Windows or Linux from [github releases](https://github.com/kraemer-lab/GRAPEVNE/releases) and launch the application. macOS release binaries are not currently published; macOS users should build from source using the developer instructions in the documentation. The default repository is [`kraemer-lab/grapevne-modules`](https://github.com/kraemer-lab/grapevne-modules). Open **Workflow**, drag the **Hello** module onto the canvas and choose **Build & Run → Test build**.

See the [quick start](https://grapevne.readthedocs.io/en/latest/getting_started/quickstart.html) for the Hello World walkthrough, the TutorialBuilder workflow and the Dengue pipeline case study.

## Repository documentation

Maintainers and coding agents should start with:

- [AGENTS.md](AGENTS.md) — build/test commands, repository conventions and known traps.
- [ARCHITECTURE.md](ARCHITECTURE.md) — component map, data flows, contracts and security boundaries.
- [TECH_DEBT.md](TECH_DEBT.md) — defect and technical-debt register (`TD-xxx`).
- [REFRESH_PLAN.md](REFRESH_PLAN.md) — staged plan for updating and maintaining the repository.
- [MIGRATION_PATH.md](MIGRATION_PATH.md) — broader architectural changes and compatibility-aware migration path.
- [CHANGELOG.md](CHANGELOG.md) — release notes for the v2 reset.
- [rfc/](rfc/README.md) — contract v2, module repository v2 and core/CLI design records.
- [adr/](adr/README.md) — accepted architecture decisions.

## Project status

The Node-first v2 reset is merged into canonical upstream
`kraemer-lab/GRAPEVNE` and is released as the **0.5.0 pre-release**. Development
continues on a development fork and is merged upstream through reviewed pull
requests; see [MIGRATION_PATH.md](MIGRATION_PATH.md),
[CHANGELOG.md](CHANGELOG.md) and [AGENTS.md](AGENTS.md) §8.

- `schema/` contains the v2 contract.
- `core/` is the TypeScript/Node v2 core (schema/model/repository validation,
  flat/composite build, lockfile, Node Git, Snakemake CLI adapter and `gvne` CLI).
- Electron discovers local and remote v2 repositories, builds and runs v2 scenes
  through the core, fetches/caches remote modules, edits and forks composite
  modules, and saves/loads v2 scenes. The default repository is
  [`kraemer-lab/grapevne-modules`](https://github.com/kraemer-lab/grapevne-modules),
  which includes HelloWorld, TutorialBuilder, Dengue DTA and Dengue HyPhy v2
  workflows.
- v1 formats and the v1 importer have been removed (ADR-0009).
- Python is kept only as the external Snakemake/conda execution runtime.
  PyInstaller and the Python application sidecar have been removed (ADR-0007).
- The app bundles a pinned micromamba binary and creates a pinned Snakemake v9
  environment on first run under the user data directory (ADR-0008).

## Have a question?

Check out our [Q&A Board](https://github.com/kraemer-lab/GRAPEVNE/discussions/categories/q-a), it may have already been asked and answered! If not, feel free to ask!

## Found a bug?

Reporting bugs helps us to make GRAPEVNE even better. Check out our [contributing guide](https://github.com/kraemer-lab/GRAPEVNE/blob/main/CONTRIBUTING.md) for advice on raising issues.

## Have a feature request?

We love ideas - check out our [Ideas board](https://github.com/kraemer-lab/GRAPEVNE/discussions/categories/ideas) and propose yours! We can discuss how to best take your proposal from idea to GRAPEVNE implementation!
