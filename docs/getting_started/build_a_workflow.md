# Build a workflow

## Build and run

Open **Build & Run** and choose:

- **Test build** — builds the workflow and runs it with the configured Snakemake arguments.
- **Delete test build** — removes the temporary build folder.
- **Build workflow** — creates a distributable workflow archive. It may use
  modules from any combination of local and online repositories.
- **Publish workflow** — creates a distributable workflow archive that must use
  online modules only. Local sources are rejected before the build starts.

Both commands download a runnable archive containing the generated workflow,
module sources, `grapevne_helper.py`, `README.md`, `environment.yaml`,
`run.sh`, `run.ps1`, `run.cmd`, `scene.json` and `grapevne.lock.json`. The
archive does not contain Snakemake or conda; see
[Run an exported workflow](run_workflow.md).

The default arguments are `--cores 1 --use-conda`. They can be changed in
**Settings → Execution**.

## Multiple repositories

A workflow can combine modules from any number of local and online v2
repositories. Local repositories are taken from the active repositories in
**Settings → Repositories**; the repository path is passed to the core only for
the build and is never written into the published scene as a local path.

- Test builds and **Build workflow** accept mixed local/online sources.
- **Publish workflow** requires every source, including sources inside composite
  modules, to be an online module. A local source inside a composite scene that
  was loaded from an online repository is treated as part of that online
  repository; use an explicit online source for modules in another repository.
  The published archive contains the generated workflow, a self-contained copy
  of module sources, `scene.json` with the original sources and custom
  parameters, and `grapevne.lock.json`.
- The lockfile records each module's repository, source ref, resolved commit and
  content/config hashes. For remote branches or tags the lockfile commit is the
  commit resolved at publish time.

## Workflow parameters

Use **Parameters** in the builder header to define reusable values. Each
parameter has a type, default and optional description. Select the label icon
beside a module parameter to bind it to a workflow parameter. Bindings are
resolved when the workflow is built.

## Composite modules

A composite module contains its own scene. Double-click it on the canvas, or
select it and choose **Open module**, to inspect it in a new tab.

- Local composite modules can be edited and saved back to their source with
  **Save module**.
- Remote composite modules are read-only until **Fork module** copies them into
  a local v2 repository.
- Builds always run from the root workflow and flatten composites in the core.
  Composite scenes may use modules from other repositories.

## Saving scenes

Use **Scene → Save scene** to export the current root workflow as a v2 scene.
**Scene → Load scene** loads a v2 scene. Unsupported legacy scenes are rejected.
