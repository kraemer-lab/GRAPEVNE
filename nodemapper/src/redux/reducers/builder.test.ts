import {
  builderActivateSceneTab,
  builderAddSceneTab,
  builderCloseSceneTab,
  builderLogEvent,
  builderRunFinished,
  builderRunStarted,
  builderSetEdges,
  builderSetNodes,
  builderSetWorkflowParameters,
} from 'redux/actions';
import builderReducer from './builder';

const node = (id: string) => ({ id, type: 'standard', position: { x: 0, y: 0 }, data: {} });
const edge = (id: string) => ({ id, source: 'a', target: 'b' });

test('scene tabs preserve independent root and nested graphs', () => {
  let state = builderReducer(undefined, { type: '@@init' });
  const rootNodes = [node('root-node')] as any[];
  const rootEdges = [edge('root-edge')] as any[];

  state = builderReducer(state, builderSetNodes(rootNodes));
  state = builderReducer(state, builderSetEdges(rootEdges));
  expect(state.tabs[0].nodes).toEqual(rootNodes);
  expect(state.tabs[0].edges).toEqual(rootEdges);

  state = builderReducer(
    state,
    builderAddSceneTab({
      id: 'tab-root-composite',
      title: 'Composite',
      parentId: 'root',
      parentNodeId: 'composite',
      readonly: true,
      nodes: [node('nested-node')] as any[],
      edges: [],
    }),
  );
  expect(state.activeTabId).toEqual('tab-root-composite');
  expect(state.nodes.map((item) => item.id)).toEqual(['nested-node']);

  state = builderReducer(state, builderActivateSceneTab('root'));
  expect(state.nodes).toEqual(rootNodes);
  expect(state.edges).toEqual(rootEdges);

  state = builderReducer(state, builderCloseSceneTab('tab-root-composite'));
  expect(state.tabs.map((tab) => tab.id)).toEqual(['root']);

  state = builderReducer(
    state,
    builderSetWorkflowParameters({ threshold: { type: 'number', default: 0.5 } }),
  );
  expect(state.workflow_parameters.threshold.default).toEqual(0.5);
});

test('run monitor tracks Snakemake progress and completion', () => {
  let state = builderReducer(undefined, { type: '@@init' });
  state = builderReducer(state, builderRunStarted({ startedAt: 1000 }));
  state = builderReducer(state, builderLogEvent('rule copy_run:\n'));
  expect(state.run.currentJob).toEqual('copy_run');
  state = builderReducer(state, builderLogEvent('Finished job 0.\n1 of 2 steps (50%) done\n'));

  expect(state.run.status).toEqual('running');
  expect(state.run.currentJob).toBeUndefined();
  expect(state.run.completed).toEqual(1);
  expect(state.run.total).toEqual(2);

  state = builderReducer(
    state,
    builderRunFinished({ status: 'succeeded', finishedAt: 2000 }),
  );
  expect(state.run.status).toEqual('succeeded');
  expect(state.run.finishedAt).toEqual(2000);
});
