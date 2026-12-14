#!/usr/bin/env python3
import json
import os
import subprocess
import sys

micromamba = os.environ["GRAPEVNE_MICROMAMBA"]
root = os.environ["MAMBA_ROOT_PREFIX"]
conda_root = os.environ["GRAPEVNE_CONDA_ROOT"]
env = dict(os.environ)
env["MAMBA_ROOT_PREFIX"] = root

args = sys.argv[1:]
if args == ["--version"]:
    print("conda 25.9.0")
    raise SystemExit(0)
if args[:2] == ["info", "--json"]:
    data = json.loads(
        subprocess.check_output([micromamba, "info", "--json"], env=env, text=True)
    )
    data.update(
        {
            "conda_prefix": conda_root,
            "root_prefix": conda_root,
            "conda_version": "25.9.0",
            "envs_dirs": data.get(
                "envs directories", [os.path.join(conda_root, "envs")]
            ),
            "pkgs_dirs": data.get("package cache", [os.path.join(conda_root, "pkgs")]),
        }
    )
    print(json.dumps(data))
    raise SystemExit(0)
if args and args[0] == "config" and "--get" in args and "channel_priority" in args:
    print(json.dumps({"get": {"channel_priority": "strict"}}))
    raise SystemExit(0)
if args[:2] == ["env", "create"]:
    args = [arg for arg in args if arg != "--no-default-packages"]
os.execv(micromamba, [micromamba, *args])
