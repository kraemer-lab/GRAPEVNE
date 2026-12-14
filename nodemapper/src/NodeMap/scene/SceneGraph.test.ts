import { Node } from './Flow';
import { SceneToGraph } from './SceneGraph';

const source = {
  type: 'local',
  repo: 'test-repo',
  manifest_version: 2,
  path: 'modules/Tutorial/copy_run',
  ref: { kind: 'branch', value: 'main' },
};

const moduleEntry: Record<string, any> = {
  name: 'copy_run',
  title: 'Copy run',
  type: 'module',
  source,
  repo: { type: 'local', url: '/tmp/test-repo' },
  ports: [{ ref: 'in', label: 'Input' }],
  outputs: [{ ref: 'out', namespace: 'out' }],
  composite: false,
  config: {
    snakefile: '/tmp/test-repo/modules/Tutorial/copy_run/workflow/Snakefile',
    config: { threshold: 2 },
  },
};

const scene = {
  schema_version: 2,
  nodes: [
    {
      id: 'copy',
      type: 'module',
      name: 'Copy run',
      source,
      config: { threshold: 4 },
      position: { x: 10, y: 20 },
    },
  ],
  edges: [],
  groups: [],
};

test('SceneToGraph hydrates v2 nodes from repository metadata', () => {
  const graph = SceneToGraph(scene, [moduleEntry]);
  expect(graph.nodes).toHaveLength(1);
  expect(graph.parameters).toEqual({});
  const node = graph.nodes[0] as Node;
  expect(node.id).toEqual('copy');
  expect(node.position).toEqual({ x: 10, y: 20 });
  expect(node.data.config.name).toEqual('Copy run');
  expect(node.data.config.ports).toEqual([{ ref: 'in', label: 'Input' }]);
  expect(node.data.config.config.config.threshold).toEqual(4);
});

test('SceneToGraph preserves composite and x-ui presentation metadata', () => {
  const composite = { ...scene, nodes: [{ ...scene.nodes[0], id: 'pipeline' }] };
  const graph = SceneToGraph(composite, [{ ...moduleEntry, composite: true, scene: 'scene.json' }]);
  expect((graph.nodes[0] as Node).data.config.composite).toBe(true);
  expect((graph.nodes[0] as Node).data.config.scene).toEqual('scene.json');

  const withUi = {
    ...scene,
    groups: [{ id: 'g1', name: 'Group', 'x-ui': { position: { x: 1, y: 2 } } }],
    edges: [{ id: 'e1', source: 'copy', target: 'copy' }],
  };
  const graphWithUi = SceneToGraph(withUi, [moduleEntry]);
  expect(graphWithUi.nodes[0].type).toEqual('group');
  expect(graphWithUi.edges[0].id).toEqual('e1');
});
