# Run an exported workflow

**Build workflow** and **Publish workflow** download a runnable workflow archive.
The archive contains:

```text
README.md
environment.yaml
run.sh
run.ps1
run.cmd
config/config.yaml
workflow/Snakefile
workflow/grapevne_helper.py
workflow/modules/...
grapevne.lock.json
scene.json
grapevne.json
```

The archive contains the module sources and the GRAPEVNE helper. It does **not**
contain Snakemake, conda or the application's micromamba runtime.

## Requirements

- conda or mamba on `PATH`
- Network access for the first conda environment creation

The run scripts create a local `.grapevne/env` from `environment.yaml`, verify
that it contains Snakemake 9.27.2, and then launch the exported workflow. You do
not need a separate Snakemake installation, and any unrelated `snakemake` on
`PATH` is ignored.

## Run

macOS/Linux:

```bash
./run.sh
```

If the archive was unpacked without executable permissions:

```bash
bash run.sh
```

Windows PowerShell:

```powershell
.\run.ps1
```

Windows command prompt:

```bat
run.cmd
```

The first run creates `.grapevne/env` with conda or mamba. Later runs reuse it
after checking the Snakemake version.

Pass extra Snakemake arguments after the command:

```bash
./run.sh --cores 4 --dry-run
```

Results are written under `results/`. The `scene.json` and
`grapevne.lock.json` files record the original graph and resolved module
revisions.
