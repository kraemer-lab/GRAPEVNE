import * as actions from '../actions';

import { createReducer } from '@reduxjs/toolkit';
import { Edge, Node } from 'NodeMap/scene/Flow';
import { ConfigPaneDisplay, ISceneTab, IWorkflowParameter } from 'redux/types';

export interface IModulesListConfig {
  config: {};
  snakefile: {};
}

export interface IModulesListRepo {
  type: string;
  listing_type: 'DirectoryListing'; // can be extended to support other types
  url: string;
}

export interface IModulesListEntry {
  config: IModulesListConfig;
  name: string;
  org: string;
  repo: IModulesListRepo;
  type: 'source' | 'module';
  title?: string;
  version?: string;
  description?: string;
  composite?: boolean;
  scene?: string;
  params_schema?: Record<string, unknown>;
  ports?: Record<string, unknown>[];
  outputs?: Record<string, unknown>[];
  source?: Record<string, unknown>;
}

export type IModulesList = IModulesListEntry[];

export type RunStatus = 'idle' | 'running' | 'succeeded' | 'failed';

export interface IRunMonitor {
  status: RunStatus;
  startedAt?: number;
  finishedAt?: number;
  currentJob?: string;
  completed: number;
  failed: number;
  total?: number;
  error?: string;
}

export interface IBuilderState {
  // Builder state
  statustext: string;
  nodeinfo: string;
  modules_list: IModulesList;
  can_selected_expand: boolean;
  config_pane_display: string;
  logtext: string;
  workdir: string;
  modules_loading: boolean;
  build_in_progress: boolean;
  terminal_mounted: boolean;
  selected_nodes: Node[];
  tabs: ISceneTab[];
  activeTabId: string;
  workflow_parameters: Record<string, IWorkflowParameter>;
  run: IRunMonitor;

  // react-flow parameters
  nodes: Node[];
  edges: Edge[];
}

// Defaults
const default_nodes = [] as Node[];
const default_edges = [] as Edge[];

// State
const builderStateInit: IBuilderState = {
  // Builder state
  statustext: 'Idle',
  nodeinfo: '{}', // {} required to be a valid JSON string
  can_selected_expand: true,
  config_pane_display: ConfigPaneDisplay.None,
  logtext: ' ',
  modules_list: [],
  workdir: '',
  modules_loading: false,
  build_in_progress: false,
  terminal_mounted: false,
  selected_nodes: [],
  tabs: [
    {
      id: 'root',
      title: 'Workflow',
      readonly: false,
      nodes: default_nodes,
      edges: default_edges,
    },
  ],
  activeTabId: 'root',
  workflow_parameters: {},
  run: {
    status: 'idle',
    completed: 0,
    failed: 0,
  },

  // react-flow parameters
  nodes: default_nodes,
  edges: default_edges,
};

const activeTab = (state: IBuilderState): ISceneTab | undefined =>
  state.tabs.find((tab) => tab.id === state.activeTabId);

const syncActiveTab = (state: IBuilderState): void => {
  const tab = activeTab(state);
  if (tab) {
    tab.nodes = state.nodes;
    tab.edges = state.edges;
  }
};

// Nodemap
const builderReducer = createReducer(builderStateInit, (builder) => {
  builder
    .addCase(actions.builderSetNodes, (state, action) => {
      state.nodes = action.payload as Node[];
      syncActiveTab(state);
      console.log('Set nodes: ', state.nodes);
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderAddNode, (state, action) => {
      state.nodes = state.nodes.concat(action.payload as Node);
      syncActiveTab(state);
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderAddNodes, (state, action) => {
      state.nodes = state.nodes.concat(action.payload as Node[]);
      syncActiveTab(state);
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderSetEdges, (state, action) => {
      state.edges = action.payload as Edge[];
      syncActiveTab(state);
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderUpdateNode, (state, action) => {
      const newnode = action.payload as Node;
      state.nodes = state.nodes.map((node) => {
        return node.id === newnode.id ? newnode : node;
      });
      syncActiveTab(state);
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderLoadNodemap, (state, action) => {
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderSaveNodemap, (state, action) => {
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderBuildAsModule, (state, action) => {
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderBuildSelectionAsModule, (state, action) => {
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderBuildAsWorkflow, (state, action) => {
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderAddLink, (state, action) => {
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderNodeSelected, (state, action) => {
      // Action intercepted in middleware to control display
      state.config_pane_display = ConfigPaneDisplay.Node;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderNodeSelectedByID, (state, action) => {
      // Action intercepted in middleware to control display
      state.config_pane_display = ConfigPaneDisplay.Node;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderNodeDeselected, (state, action) => {
      // Action intercepted in middleware to control display
      state.config_pane_display = ConfigPaneDisplay.None;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderGetRemoteModules, (state, action) => {
      // Get list of remote actions
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderUpdateModulesList, (state, action) => {
      // Accepts string representation or JSON (modules_list should be a list!)
      state.modules_list = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderUpdateStatusText, (state, action) => {
      // Accepts strings or {msg: string}
      if (Object.keys(action.payload).length === 0) state.statustext = 'Idle';
      if (typeof action.payload === 'string') state.statustext = action.payload;
      else if ('msg' in action.payload) state.statustext = action.payload['msg'];
      else state.statustext = 'WARNING: Unknown status message format';
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderUpdateNodeInfo, (state, action) => {
      state.nodeinfo = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderUpdateNodeInfoKey, (state, action) => {
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderLogEvent, (state, action) => {
      let text = '';
      if (typeof action.payload === 'string') text = action.payload;
      else if ('msg' in action.payload) text = action.payload['msg'];
      else text = 'WARNING: Unknown log format';
      if (state.run.status === 'running') trackRunLog(state.run, text);
      addLogEvent(state, text);
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderRunStarted, (state, action) => {
      state.run = {
        status: 'running',
        startedAt: action.payload.startedAt,
        completed: 0,
        failed: 0,
      };
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderRunFinished, (state, action) => {
      state.run = {
        ...state.run,
        status: action.payload.status,
        finishedAt: action.payload.finishedAt,
        error: action.payload.error,
      };
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderUpdateWorkdir, (state, action) => {
      state.workdir = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderSetModulesLoading, (state, action) => {
      state.modules_loading = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderBuildInProgress, (state, action) => {
      state.build_in_progress = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderSetTerminalMounted, (state, action) => {
      state.terminal_mounted = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderSetSelectedNodes, (state, action) => {
      state.selected_nodes = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderSetWorkflowParameters, (state, action) => {
      state.workflow_parameters = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderAddSceneTab, (state, action) => {
      const tab = action.payload as ISceneTab;
      const existing = state.tabs.find((item) => item.id === tab.id);
      if (existing) {
        existing.title = tab.title;
        existing.readonly = tab.readonly;
        existing.nodes = tab.nodes;
        existing.edges = tab.edges;
        existing.source = tab.source;
        existing.repoRoot = tab.repoRoot;
        existing.parameters = tab.parameters;
        state.activeTabId = existing.id;
        state.nodes = existing.nodes;
        state.edges = existing.edges;
      } else {
        state.tabs.push(tab);
        state.activeTabId = tab.id;
        state.nodes = tab.nodes;
        state.edges = tab.edges;
      }
      state.nodeinfo = '{}';
      state.selected_nodes = [];
      state.config_pane_display = ConfigPaneDisplay.None;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderActivateSceneTab, (state, action) => {
      const tab = state.tabs.find((item) => item.id === action.payload);
      if (!tab) return;
      state.activeTabId = tab.id;
      state.nodes = tab.nodes;
      state.edges = tab.edges;
      state.nodeinfo = '{}';
      state.selected_nodes = [];
      state.config_pane_display = ConfigPaneDisplay.None;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.builderCloseSceneTab, (state, action) => {
      const closing = String(action.payload);
      if (closing === 'root') return;
      const removed = new Set<string>([closing]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const tab of state.tabs) {
          if (tab.parentId && removed.has(tab.parentId) && !removed.has(tab.id)) {
            removed.add(tab.id);
            changed = true;
          }
        }
      }
      const closingActive = removed.has(state.activeTabId);
      const closingTab = state.tabs.find((tab) => tab.id === closing);
      state.tabs = state.tabs.filter((tab) => !removed.has(tab.id));
      if (closingActive) {
        const next = state.tabs.find((tab) => tab.id === closingTab?.parentId) ?? state.tabs[0];
        state.activeTabId = next?.id ?? 'root';
        state.nodes = next?.nodes ?? [];
        state.edges = next?.edges ?? [];
        state.nodeinfo = '{}';
        state.selected_nodes = [];
        state.config_pane_display = ConfigPaneDisplay.None;
      }
      console.info('[Reducer] ' + action.type);
    })
});

const MAX_LOG_CHARS = 200_000;

const trackRunLog = (run: IRunMonitor, text: string) => {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    const rule = line.match(/^rule ([^:]+):$/);
    if (rule) {
      run.currentJob = rule[1];
      continue;
    }

    const finished = line.match(/^Finished job (\d+)\.$/);
    if (finished) {
      run.completed += 1;
      run.currentJob = undefined;
      continue;
    }

    const steps = line.match(/^(\d+) of (\d+) steps \(\d+%\) done$/);
    if (steps) {
      run.completed = Number(steps[1]);
      run.total = Number(steps[2]);
      continue;
    }

    const error = line.match(/^Error in rule ([^:]+):$/);
    if (error) {
      run.failed += 1;
      run.error = `Rule ${error[1]} failed`;
      continue;
    }

    if (line.startsWith('Exiting because a job execution failed')) {
      run.status = 'failed';
      run.error = run.error ?? line;
    }
  }
};

const addLogEvent = (state: IBuilderState, text: string) => {
  text = text.trim();
  if (text === '') return;
  text += '\n';
  if (state.logtext === ' ') state.logtext = '';
  console.log('Log text: ', text);
  state.logtext += text;
  if (state.logtext.length > MAX_LOG_CHARS) {
    state.logtext = state.logtext.slice(-MAX_LOG_CHARS);
  }
  if (state.logtext === '') state.logtext = ' ';
};

export default builderReducer;
