# Module Editor

The Module Editor is a accessible from the sidebar navigation panel in GRAPEVNE.

![Module Editor](images/module_editor_sidenav.png)

The Module Editor is used to create and edit modules. A module is a collection of scripts, resources, and other files that can be used to perform a specific task. Modules can be shared with other users, and can be used to create workflows.

The Module Editor is divided into several sections, each of which is described below:
- [Repository](#repository)
- [Description](#description)
- [Interface](#interface)
- [Parameters](#parameters)
- [Environment](#environment)
- [Payload](#payload)
- [Command](#command)
- [Build](#build)

(repository)=
## Repository

Give your module a name, and select where it will be saved. You can save the module to a Project folder in a local repository, or to a zip file. You cannot save a module directly to a remote repository, although you can save to a local clone and then commit those changes manually.

There is also an option to export and import module configurations, which can be helpful when developing the module. **Open existing module** in the page header loads a local v2 module folder back into the editor. Enable **Overwrite existing module folder** before rebuilding it if you want to replace the source module in place.

![Repository](images/module_editor_repository.png)

(description)=
## Description

Provide a description of the module. This should include a brief description of what the module does, and any other relevant information. You should include a `Ports` section if there are multiple inputs, and a `Params` section if there are any parameters that can be set. For example, a simple `Email` module might look like this:
```
Send email

This module sends an email.

Inputs:
    credentials: The path to the credentials file.
    attachments: The path to the attachments.

Params:
    Credentials:
        Filename (str): The name of the credentials file.
    Server:
        SMTP Server (str): The SMTP server to use.
        SMTP Port (int): The port to use for the SMTP server.
    Message:
        Subject (str): The subject of the email.
        Body (str): The body of the email.
        Recipients (str): A comma separated list of email addresses to send the email to.
        Attachments (list[str]): A list of filenames to attach to the email.
```

(interface)=
## Interface

Define the module's input ports, the files required by the module, and the files it generates. Required input ports must be connected before a workflow can be built. Output files are exposed to downstream modules through the module output namespace. The current build supports one output namespace per module; place multiple generated files inside that namespace.

(parameters)=
## Parameters

Parameters are provided in [YAML](https://yaml.org/) format. For example:
```yaml
param_str: "hello"
param_num: 12
```

(environment)=
## Environment

GRAPEVNE is built on Snakemake which makes heavy use of `conda` as its environment manager. This means that you can specify the environment that the module should run in by providing a `conda` environment file. This file should be a `yaml` file that specifies the dependencies that the module requires.

For example, here we see how to specify a `conda` environment file that specifies that the module requires `numpy` (a Python library). In order to install `numpy`, we need to specify that we want to use the `pip` package manager, and then specify that we want to install `numpy` using `pip`. Note that we *do not* need to specify the `python` package (unless we specifically want to pin to a particular version of Python), as snakemake runs through Python anyway (and this produces a smaller conda environment).
```
name: myenv
channels:
  - bioconda
  - conda-forge
dependencies:
  - pip
  - pip:
    - numpy
```

(payload)=
## Payload

Add scripts and resources that should be copied into the module. Scripts can be referenced in the command by their input label.

(command)=
## Command

Specify the command executed by the generated Snakemake rule. Parameters can be referenced as `{params.Name}`, input files as `{input.Label}` and outputs as `{output.Label}`. Example:

```
python {input.script} --input {input.infile} --output {output.outfile} --param {params.setting1}
```

(build)=
## Build

Build the module. If a local repository is specified, the module will be built and saved to the local repository. If the zip option is selected, the module will be built and saved as a zip file. You cannot save a module directly to a remote repository, although you can save to a local clone and then commit those changes manually.
