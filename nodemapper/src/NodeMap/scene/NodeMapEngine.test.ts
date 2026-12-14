import NodeMapEngine from './NodeMapEngine';
import { Node } from './Flow';

const source = {
  type: 'local',
  repo: 'test-repo',
  manifest_version: 2,
  path: 'modules/Tutorial/touch',
  ref: { kind: 'branch', value: 'main' },
};

const nodes = [
  {
    id: 'g0',
    type: 'group',
    position: { x: 0, y: 0 },
    style: { width: 200, height: 100 },
    data: {
      color: 'rgba(207, 182, 255, 0.4)',
      config: {
        name: 'Group',
        type: null,
        config: { snakefile: '', config: { ports: [], namespace: null } },
      },
    },
  },
  {
    id: 'n0',
    type: 'standard',
    position: { x: 20, y: 20 },
    parentId: 'g0',
    data: {
      color: '#44aa44',
      config: {
        name: 'Touch',
        type: 'source',
        source,
        ports: [],
        outputs: [],
        config: {
          snakefile: '/tmp/touch/workflow/Snakefile',
          config: { output: 'results/touch.txt' },
        },
      },
    },
  },
] as unknown as Node[];

const edges = [{ id: 'e0', source: 'n0', target: 'n1', sourceHandle: 'Out', targetHandle: 'in' }];

test('GetSceneJSON writes v2 nodes and preserves UI metadata', () => {
  const scene = new NodeMapEngine().GetSceneJSON(nodes, edges) as Record<string, unknown>;
  const sceneNodes = scene.nodes as Array<Record<string, unknown>>;
  const groups = scene.groups as Array<Record<string, unknown>>;

  expect(scene.schema_version).toBe(2);
  expect(sceneNodes).toHaveLength(1);
  expect(sceneNodes[0]).toMatchObject({
    id: 'n0',
    type: 'source',
    name: 'Touch',
    source,
    config: { output: 'results/touch.txt' },
    parentId: 'g0',
  });
  expect((sceneNodes[0]['x-ui'] as Record<string, unknown>).data).toBeDefined();
  expect(groups[0]).toMatchObject({ id: 'g0', name: 'Group' });
  expect((groups[0]['x-ui'] as Record<string, unknown>).position).toEqual({ x: 0, y: 0 });
});

test('GetSceneJSON includes workflow parameters', () => {
  const parameters = { threshold: { type: 'number', default: 0.5 } };
  const scene = new NodeMapEngine().GetSceneJSON(nodes, edges, parameters) as Record<string, unknown>;
  expect(scene.parameters).toEqual(parameters);
});

test('CheckNodeDependencies validates required ports locally', () => {
  const node = {
    id: 'n0',
    data: {
      config: {
        name: 'Copy',
        type: 'module',
        ports: [{ ref: 'in', label: 'Input' }],
        config: { snakefile: '', config: {} },
      },
    },
  } as unknown as Node;
  const app = new NodeMapEngine();
  expect(app.CheckNodeDependencies(node, [])).toBe('missing');
  expect(
    app.CheckNodeDependencies(node, [
      { id: 'e0', source: 'n1', target: 'n0', targetHandle: 'in' },
    ]),
  ).toBe('ok');
});
