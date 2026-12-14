import { Edge, Node } from './Flow';

type AnyRecord = Record<string, any>;

const colorForType = (type: unknown): string => {
  switch (type) {
    case 'source':
      return '#44aa44';
    case 'module':
      return '#006daa';
    case 'connector':
      return 'rgb(0,255,192)';
    case 'terminal':
      return 'rgb(192,0,255)';
    case 'disabled':
      return '#8b8c89';
    default:
      return 'rgb(128,128,128)';
  }
};

const findModule = (source: AnyRecord | undefined, modules: AnyRecord[]): AnyRecord | undefined => {
  if (!source) return undefined;
  return modules.find((module) => {
    const moduleSource = module['source'] as AnyRecord | undefined;
    return moduleSource?.path === source['path'] && moduleSource?.repo === source['repo'];
  });
};

/**
 * Convert a v2 scene document into React Flow nodes and edges.
 *
 * The scene is the source of truth for identity, source and placement. Module
 * metadata from the repository supplies ports, outputs and parameter defaults.
 * `x-ui` data is retained so saved scenes round-trip their presentation state.
 */
export const SceneToGraph = (
  scene: Record<string, unknown>,
  modules: AnyRecord[] = [],
): { nodes: Node[]; edges: Edge[]; parameters: Record<string, unknown> } => {
  const groups = ((scene['groups'] ?? []) as AnyRecord[]).map((group) => {
    const ui = (group['x-ui'] ?? {}) as AnyRecord;
    return {
      id: String(group['id']),
      type: 'group',
      position: ui.position ?? { x: 0, y: 0 },
      style: ui.style,
      extent: ui.extent,
      width: ui.width,
      height: ui.height,
      data: ui.data ?? {
        color: 'rgba(207, 182, 255, 0.4)',
        config: {
          name: group['name'],
          type: null,
          config: {
            snakefile: '',
            config: { ports: [], namespace: null },
          },
        },
      },
    } as Node;
  });

  const nodes = ((scene['nodes'] ?? []) as AnyRecord[]).map((node) => {
    const ui = (node['x-ui'] ?? {}) as AnyRecord;
    const source = node['source'] as AnyRecord | undefined;
    const module = findModule(source, modules);
    let entry = ui.data as AnyRecord | undefined;

    if (entry && module) {
      const moduleConfig = (entry.config ?? {}) as AnyRecord;
      entry = {
        ...entry,
        config: {
          ...moduleConfig,
          composite: moduleConfig.composite ?? module['composite'],
          scene: moduleConfig.scene ?? module['scene'],
          params_schema: moduleConfig.params_schema ?? module['params_schema'],
        },
      };
    }

    if (!entry) {
      const moduleConfig = (module?.['config'] ?? {}) as AnyRecord;
      const values = {
        ...((moduleConfig['config'] ?? {}) as AnyRecord),
        ...(typeof node['config'] === 'object' && node['config'] !== null
          ? (node['config'] as AnyRecord)
          : {}),
      };
      entry = {
        color: colorForType(node['type']),
        config: {
          name: node['name'],
          title: module?.['title'] ?? node['name'],
          type: node['type'],
          source,
          repo: module?.['repo'],
          ports: module?.['ports'] ?? [],
          outputs: module?.['outputs'] ?? [],
          composite: Boolean(module?.['composite']),
          scene: module?.['scene'],
          params_schema: module?.['params_schema'],
          docstring: module?.['docstring'] ?? module?.['description'] ?? '',
          config: {
            ...moduleConfig,
            config: values,
          },
        },
      };
    }

    return {
      id: String(node['id']),
      type: 'standard',
      position: node['position'] ?? { x: 0, y: 0 },
      parentId: node['parentId'],
      extent: ui.extent ?? (node['parentId'] ? 'parent' : undefined),
      style: ui.style,
      width: ui.width,
      height: ui.height,
      data: entry,
    } as Node;
  });

  return {
    nodes: [...groups, ...nodes],
    edges: ((scene['edges'] ?? []) as Edge[]).map((edge) => ({ ...edge })),
    parameters: (scene['parameters'] ?? {}) as Record<string, unknown>,
  };
};
