import { dirname, join, resolve } from "node:path";

import { SchemaValidationError } from "./errors.js";
import type { Scene, SceneNode } from "./model.js";
import type { RepositoryIndex } from "./repository-index.js";
import { normalizeEmbeddedSources } from "./repository-index.js";
import { loadScene, moduleDirectory } from "./model.js";
import { resolveWorkflowParameters } from "./workflow-parameters.js";

interface Rewrite {
  node: string;
  port?: string;
}

function prefixed(parentId: string, childId: string): string {
  return `${parentId}::${childId}`;
}

/**
 * Expand composite modules (`module.yaml: scene: ...`) into their internal nodes.
 *
 * Composite modules must map every boundary port to an internal node/port and
 * expose exactly one output mapped to an internal node. Internal scene sources
 * are resolved through the repository index, so composites may span repositories.
 */
export function expandScene(
  scene: Scene,
  repositories: RepositoryIndex,
  stack: Set<string> = new Set(),
  inheritedParameters: Record<string, unknown> = {},
): Scene {
  const nodes: SceneNode[] = [];
  const edges: Record<string, unknown>[] = [];
  const groups: Record<string, unknown>[] = [];
  const incoming = new Map<string, Map<string, Rewrite>>();
  const outgoing = new Map<string, Rewrite>();

  for (const node of scene.nodes) {
    const resolved = repositories.moduleForNode(node);
    const module = resolved.module;
    if (!module.scene) {
      nodes.push(node);
      continue;
    }
    if (stack.has(module.name)) {
      throw new SchemaValidationError(`Composite module cycle detected: ${module.name}`);
    }

    const embeddedPath = join(moduleDirectory(module), module.scene);
    const embeddedScene = loadScene(embeddedPath);
    normalizeEmbeddedSources(embeddedScene, node.source);
    const embedded = expandScene(
      resolveWorkflowParameters(embeddedScene, repositories, {
        ...inheritedParameters,
        ...(scene.parameters ?? {}),
      }),
      repositories,
      new Set([...stack, module.name]),
      { ...inheritedParameters, ...(scene.parameters ?? {}) },
    );
    const embeddedDir = dirname(embeddedPath);

    if (module.outputs.length !== 1 || !module.outputs[0]?.mapping) {
      throw new SchemaValidationError(
        `${module.name}: composite modules require exactly one output with a mapping`,
      );
    }
    const outputMapping = module.outputs[0].mapping;
    outgoing.set(node.id, { node: prefixed(node.id, outputMapping.node) });

    const portMap = new Map<string, Rewrite>();
    for (const port of module.ports) {
      if (!port.mapping) {
        throw new SchemaValidationError(
          `${module.name}: composite port '${port.ref}' requires a mapping`,
        );
      }
      portMap.set(port.ref, {
        node: prefixed(node.id, port.mapping.node),
        port: port.mapping.port,
      });
    }
    incoming.set(node.id, portMap);

    for (const child of embedded.nodes) {
      nodes.push({
        ...child,
        id: prefixed(node.id, child.id),
        parentId: child.parentId ? prefixed(node.id, child.parentId) : undefined,
        config:
          typeof child.config === "string"
            ? resolve(embeddedDir, child.config)
            : child.config,
      });
    }
    for (const group of embedded.groups) {
      const id = String(group.id ?? "");
      groups.push({
        ...group,
        id: prefixed(node.id, id),
        parentId:
          typeof group.parentId === "string"
            ? prefixed(node.id, group.parentId)
            : undefined,
      });
    }
    for (const edge of embedded.edges) {
      edges.push({
        ...edge,
        source: prefixed(node.id, String(edge.source)),
        target: prefixed(node.id, String(edge.target)),
      });
    }
  }

  for (const edge of scene.edges) {
    const sourceId = String(edge.source);
    const targetId = String(edge.target);
    const sourceMap = outgoing.get(sourceId);
    const targetMap = incoming.get(targetId);
    const handle = String(edge.targetHandle ?? "");
    let resolvedEdge = { ...edge };
    if (sourceMap) {
      resolvedEdge = { ...resolvedEdge, source: sourceMap.node };
    }
    if (targetMap) {
      const target = targetMap.get(handle);
      if (!target) {
        throw new SchemaValidationError(
          `Composite module ${targetId} has no port mapping for '${handle}'`,
        );
      }
      resolvedEdge = { ...resolvedEdge, target: target.node, targetHandle: target.port };
    }
    edges.push(resolvedEdge);
  }

  return {
    ...scene,
    nodes,
    edges,
    groups,
  };
}
