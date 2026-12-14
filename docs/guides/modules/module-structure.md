# Module structure

A v2 module is a directory containing a `module.yaml` manifest.

```text
copy_run/
├── module.yaml
├── params.schema.json      # optional
├── config/
│   └── config.yaml
└── workflow/
    ├── Snakefile
    └── envs/env.yaml       # optional
```

## module.yaml

```yaml
schema_version: 2
kind: module
name: copy_run
title: Copy run
version: 1.0.0
description: Copy an input file into the result namespace.
ports:
  - ref: in
    label: Input
    description: File to copy.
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
```

## Parameter schema and defaults

`params.schema` points to a JSON Schema describing module parameters.
`params.defaults` points to the default YAML values. GRAPEVNE uses the schema to
render the correct controls — strings, numbers, booleans, enums, files and
folders — and to validate values before building.

## Runtime helper

Generated workflows include `workflow/grapevne_helper.py`. A module Snakefile uses
it to resolve namespaced inputs and outputs:

```python
from grapevne_helper import Grapevne

gv = Grapevne(config)

rule copy_run:
    input:
        gv.input("in", "data.csv")
    output:
        gv.output("out", "data.csv")
    shell:
        "cp {input} {output}"
```

The helper also provides `gv.params()` for nested values, and
`gv.resource()`, `gv.env()`, `gv.log()`, `gv.benchmark()` and `gv.script()` for
module-relative files. It has no third-party dependencies and performs no
network access.

For a worked before/after conversion, see
[Convert a Snakemake workflow](convert-snakemake.md).

## Composite modules

A composite module adds a `scene` field pointing to a v2 scene:

```yaml
scene: scene.json
```

Its ports and outputs must map to nodes and ports inside that scene. GRAPEVNE
opens composites in tabs and flattens them during build.
