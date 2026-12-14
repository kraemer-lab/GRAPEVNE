import sys
from pathlib import Path

Path(snakemake.output[0]).write_text(sys.prefix)  # noqa: F821
