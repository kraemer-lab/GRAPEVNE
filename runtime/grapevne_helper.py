"""Small boundary helper for GRAPEVNE v2 modules.

This file is copied into generated workflows. It deliberately has no external
dependencies and does not install anything at runtime.
"""

from __future__ import annotations

import os

_MISSING = object()


class Grapevne:
    def __init__(self, config):
        self.config = config or {}
        meta = self.config.get("gvne", {})
        self.inputs = meta.get("inputs", {}) or {}
        self.outputs = meta.get("outputs", {}) or {}
        self.namespace = meta.get("namespace", "out")
        self.directory = meta.get("directory", "")

    @staticmethod
    def _path(namespace, *parts):
        return os.path.join("results", namespace, *parts)

    @staticmethod
    def _join(base, *parts):
        return os.path.join(base, *parts)

    def input(self, port="in", *parts):
        """Return a resolved input path, or None for an unconnected optional port."""
        namespace = self.inputs.get(port)
        if namespace == "":
            return None
        if namespace is None:
            namespace = port
        return self._path(namespace, *parts)

    def output(self, port=None, *parts):
        """Return a resolved output path for the module's output namespace."""
        if port is None:
            port = next(iter(self.outputs), "out")
        namespace = self.outputs.get(port, self.namespace)
        return self._path(namespace, *parts)

    def param(self, key, default=_MISSING):
        """Return a module parameter (top-level config value)."""
        if key in self.config:
            return self.config[key]
        if default is not _MISSING:
            return default
        raise KeyError(f"Missing module parameter: {key}")

    def params(self, *keys):
        """Return a nested module parameter, e.g. params("Triggers", "Done")."""
        value = self.config
        for key in keys:
            if not isinstance(value, dict) or key not in value:
                raise KeyError(f"Missing module parameter: {'.'.join(map(str, keys))}")
            value = value[key]
        return value

    def resource(self, *parts):
        """Return a path inside the module resources directory."""
        return self._join(self.directory, "resources", *parts)

    def env(self, *parts):
        """Return a module-relative path inside the workflow envs directory."""
        return self._join("envs", *parts)

    def log(self, *parts):
        """Return a module-local log path."""
        return self._join("logs", self.namespace, *parts)

    def benchmark(self, *parts):
        """Return a module-local benchmark path."""
        return self._join("benchmarks", self.namespace, *parts)

    def script(self, *parts):
        """Return a path inside the module workflow scripts directory."""
        return self._join(self.directory, "workflow", "scripts", *parts)


__all__ = ["Grapevne"]
