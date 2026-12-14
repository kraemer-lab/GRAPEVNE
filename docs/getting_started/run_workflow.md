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

- Snakemake 9.27.2
- conda, mamba or micromamba
- Network access for the first conda environment creation

Create the environment from the included file with micromamba, mamba or conda,
then activate it.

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

Pass extra Snakemake arguments after the command:

```bash
./run.sh --cores 4 --dry-run
```

Results are written under `results/`. The `scene.json` and
`grapevne.lock.json` files record the original graph and resolved module
revisions.
