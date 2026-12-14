import { SchemaValidationError } from "./errors.js";
import type { Scene, SceneNode, SceneParameter } from "./model.js";
import type { RepositoryIndex } from "./repository-index.js";
import { moduleForNode, readValues } from "./module-utils.js";

type Values = Record<string, unknown>;

function isRecord(value: unknown): value is Values {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Resolve workflow-parameter bindings and remove `:key` metadata from the
 * values written into the generated workflow config.
 *
 * A binding is stored beside the bound value:
 *
 * ```yaml
 * threshold: 0.8
 * ":threshold":
 *   param: global_threshold
 * ```
 */
export function resolveWorkflowParameters(
  scene: Scene,
  repositories: RepositoryIndex,
  inheritedParameters: Record<string, unknown> = {},
): Scene {
  const resolveParameter = (name: unknown): unknown => {
    const key = String(name ?? "");
    const parameter =
      scene.parameters?.[key] ?? (inheritedParameters[key] as SceneParameter | undefined);
    if (!parameter) {
      throw new SchemaValidationError(`Unknown workflow parameter '${key}'`);
    }
    if (parameter.default === undefined) {
      throw new SchemaValidationError(`Workflow parameter '${key}' has no default value`);
    }
    return parameter.default;
  };

  const clean = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(clean);
    if (!isRecord(value)) return value;
    const result: Values = {};
    for (const [key, child] of Object.entries(value)) {
      if (key.startsWith(":")) continue;
      const metadata = value[`:${key}`];
      result[key] =
        isRecord(metadata) && metadata.param !== undefined
          ? clean(resolveParameter(metadata.param))
          : clean(child);
    }
    return result;
  };

  const nodes = scene.nodes.map((node: SceneNode) => {
    const module = moduleForNode(node, repositories);
    const values = readValues(module, node, scene, false);
    return { ...node, config: clean(values) as Values };
  });

  return { ...scene, nodes };
}
