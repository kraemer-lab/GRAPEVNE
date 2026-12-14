# Generated-workflow runtime helper

`grapevne_helper.py` is copied into generated workflows by the TypeScript build.
It has no third-party dependencies and performs no network access.

Module Snakefiles import it to resolve namespaced inputs/outputs and parameters:

```python
from grapevne_helper import Grapevne

gv = Grapevne(config)

rule copy_run:
    input:
        gv.input("in", "data.csv")
    output:
        gv.output("out", "data.csv")
    params:
        threshold=gv.param("threshold", 0.5)
    shell:
        "cp {input} {output}"
```
