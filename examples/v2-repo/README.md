# GRAPEVNE v2 example repository

Small reference repository for the v2 module format and the TypeScript core.
It is intentionally dependency-free and contains no large data. The published
reference repository is <https://github.com/kraemer-lab/grapevne-modules>.

```text
examples/v2-repo/
├── grapevne.repo.yaml
├── modules/Tutorial/
│   ├── touch/       # source module
│   ├── copy_run/    # single-input module
│   └── pipeline/    # composite module
├── scenes/
│   ├── flat.json
│   └── composite.json
└── golden/flat/     # expected build output
```

## Authoring a module

Each module has:

- `module.yaml` — identity, version, ports, outputs, params schema, entrypoint.
- `config/config.yaml` — parameter values only.
- `workflow/Snakefile` — normal Snakemake, using the small boundary helper.

### `module.yaml`

```yaml
schema_version: 2
kind: module
name: copy_run
title: Copy run
version: 1.0.0
ports:
  - ref: in
    label: Input
outputs:
  - ref: out
    namespace: out
    label: Result
params:
  schema: params.schema.json
  defaults: config/config.yaml
entrypoint: workflow/Snakefile
environment: workflow/envs/env.yaml
```

### `config/config.yaml`

```yaml
input: results/in/data.csv
output: results/out/data.csv
```

No `input_namespace`, `output_namespace`, `ports` or `:param` metadata.

### `workflow/Snakefile`

```python
configfile: "config/config.yaml"
from grapevne_helper import Grapevne

gv = Grapevne(config)

rule all:
    input:
        gv.output("out", "data.csv")

rule copy_run:
    input:
        gv.input("in", "data.csv")
    output:
        gv.output("out", "data.csv")
    shell:
        "cp {input} {output}"
```

The build injects a reserved `gvne` block into the module config:

```yaml
gvne:
  inputs:
    in: touch
  outputs:
    out: copy_run
  namespace: copy_run
```

`grapevne_helper.py` is copied into the generated workflow by the build and has no
external dependencies. Do not install `grapevne` at runtime.

## Building

From `core/`:

```bash
yarn gvne validate ../examples/v2-repo
yarn gvne build ../examples/v2-repo/scenes/flat.json \
  --repo ../examples/v2-repo -o /tmp/gvne-build
yarn gvne build ../examples/v2-repo/scenes/composite.json \
  --repo ../examples/v2-repo -o /tmp/gvne-composite
```
