# GRAPEVNE Builder

GRAPEVNE Builder is the graphical interface that allows modules to be connected
to one another and built to snakemake workflows (that can themselves be imported
back into the builder). This permits the construction of hierarchical pipelines.

The GRAPEVNE builder is distributed for download as a binary executable via
[github Release](https://github.com/kraemer-lab/GRAPEVNE).

The GRAPEVNE Builder uses `electron` to encapsulate a TypeScript/Redux-React
front-end, with a TypeScript/Node core for schema, build, repository and scene
operations. Python is used only for external Snakemake/conda workflow execution;
the legacy PyInstaller sidecar has been removed.

## Publishing workflow

To publish GRAPEVNE follow these steps:

1. Update the version numbers to match in:
 - `electron-app/package.json`
 - `nodemapper/package.json`
 - `builder/pyproject.toml`
 - `runner/pyproject.toml`
1. Create a PR called "Make version 0.3.1" (or similar) and merge into `main`.
1. Tag the commit with the verison number, e.g. `git tag v0.3.1` (check that the tag is associated with the correct commit using `git log` before pushing). Push the tag to github with `git push --tags` (note that this is the only time that a push to the main branch should be used).

Publishing the tag will trigger the github action `Publish` creating a new _draft_ release (e.g. v1.0.0) and populates it with builds as configured in `forge.config.js`. Once the draft is ready, edit the release to make it public.

## Upgrading Electron

The current desktop baseline is **Electron 45 / Chromium 156 / Node 24**.
`run_postbuild_tests.sh` uses `scripts/fetch-chromedriver.mjs` to download the
matching Chromedriver binary for the installed Electron version and prepends
`node_modules/.cache/chromedriver` to `PATH` before running Selenium.

When upgrading Electron:

- update `electron` in `electron-app/package.json`; the post-build harness
  fetches the matching Chromedriver version automatically;
- update the Selenium browser version in
  `electron-app/postbuild_tests/smoke.test.ts` (and the archived
  `modules.test.ts`) to match the new Chromium major;
- keep `node-abi` new enough for `@electron/rebuild`;
- update Node in `.github/workflows/*` and the `engines` fields together;
- run the packaged post-build suite on macOS, Linux and Windows.
