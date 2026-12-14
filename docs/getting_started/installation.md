# Installation

## Download

You can download the latest version of GRAPEVNE for Windows or Linux from
[github releases](https://github.com/kraemer-lab/GRAPEVNE/releases) and get started straight away:

<div style="text-align: center; margin-bottom: 20px;">
    <a href="https://github.com/kraemer-lab/GRAPEVNE/releases" download style="display: inline-block; margin: 0 auto 20px auto; padding: 15px 30px; background-color: #28a745; color: white; text-decoration: none; border-radius: 5px; font-size: 18px;">
    Download GRAPEVNE
    </a>
</div>

```{note}
macOS release binaries are not currently published. macOS users should build
GRAPEVNE from source using the developer build instructions below. macOS is
still covered by the test matrix, but the resulting app is a local development
build and is not signed or notarized for distribution.
```

For Windows users, ensure you have [PowerShell](https://learn.microsoft.com/en-us/powershell/), which comes pre-installed as standard on most modern versions of Windows.

GRAPEVNE includes a bundled [micromamba](https://mamba.readthedocs.io/) runtime. On the first workflow run (or from **Settings → Workflow runtime**) GRAPEVNE creates a pinned [Snakemake](https://snakemake.github.io/) v9 environment under your user data directory. This first run needs an internet connection because Snakemake and its conda dependencies are downloaded from `conda-forge` and `bioconda`; later runs use the prepared environment. You do not need to install Python, Snakemake or conda separately to use GRAPEVNE.

To launch exported workflows outside of GRAPEVNE you will need your own Snakemake/conda installation.

Native Windows is supported for portable and Python-based modules. Modules that shell out to Unix-only tools may require WSL or a portable rewrite; WSL integration is not part of the current release.

## Developer build

GRAPEVNE comes with a dev container (located in `.devcontainer`).

For manual builds you will need to have the following dependencies installed:
- [Node.js 24 LTS](https://nodejs.org/en) and the [Yarn 4](https://yarnpkg.com/) package manager (managed with `corepack`)
- Python 3.13 is only needed if you are building the documentation or running the standalone Snakemake CI checks

To build locally, clone the GRAPEVNE repository and run the build script:

```
git clone git@github.com:kraemer-lab/GRAPEVNE.git -b main
cd GRAPEVNE
./build.sh
```

```{note}
On modern MacOS machines with M-Series processors you will likely need to install the
following additional dependencies in order to allow `node-canvas` to compile. These can
be installed via homebrew:
`brew install pkg-config pixman cairo glib pango`
or conda:
`conda install pkg-config pixman cairo glib pango`. No additional installation is
necessary if you are using the dev-container.
```

This will generate the GRAPEVNE Builder app for your system, located in
an appropriately named subfolder of `electron-app/out`.
