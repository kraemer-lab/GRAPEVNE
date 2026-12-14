# grapevne-core (TypeScript)

Node/TypeScript application core for the GRAPEVNE reset. This package owns the
v2 schema, module/scene/repository models and validation. It replaces the
temporary Python reference; Python remains only as the Snakemake/conda execution
runtime.

```bash
yarn install
yarn typecheck
yarn test
yarn gvne version
yarn gvne validate ../examples/v2-repo
yarn gvne modules list ../examples/v2-repo --json
yarn gvne module init /tmp/my_module --name my_module --input in --param threshold=0.5
yarn gvne build ../examples/v2-repo/scenes/flat.json --repo ../examples/v2-repo -o /tmp/build
# --repo may be repeated for workflows that span repositories
yarn gvne lock ../examples/v2-repo/scenes/flat.json --repo ../examples/v2-repo -o /tmp/grapevne.lock.json
yarn gvne probe --json
```

Current skeleton scope:

- v2 JSON Schema loading/validation (`../schema/`)
- `module.yaml`, `grapevne.repo.yaml` and scene validation
- local and remote repository resolution across multiple repositories
- v2 scene build: copy modules, generate `config.yaml` and `Snakefile`
- composite module expansion via `module.yaml: scene` + boundary port/output mappings
- lockfile generation with per-module repository, ref, commit and content/config hashes
- Node Git adapter (status, stage/unstage, commit, pull/push, clone)
- Snakemake CLI adapter: probe, lint, DAG, targets, delete-output, run
- `gvne` CLI: `version`, `validate`, `modules list/get`, `module init`, `build`,
  `lock`, `probe`, `lint`, `dag`, `targets`, `delete`, `run`
- `../examples/v2-repo` reference modules/scenes/golden output

v1 conversion and UI integration are next-phase.

The generated flat fixture workflow is manually verified with
`snakemake --lint` (Snakemake 8.30.0); warnings are expected for the fixture's
minimal rules.
