import { createAction } from '@reduxjs/toolkit';
import { Node } from 'gui/Builder/components/Flow';
import { Edge } from 'reactflow';
import { IModulesList } from 'redux/reducers/builder';
import { ISceneTab, IWorkflowParameter } from 'redux/types';

export const builderSetNodes = createAction<Node[]>('builder/set-nodes');
export const builderAddNode = createAction<Node>('builder/add-node');
export const builderAddNodes = createAction<Node[]>('builder/add-nodes');
export const builderUpdateNode = createAction<Node>('builder/update-node');
export const builderSetEdges = createAction<Edge[]>('builder/set-edges');
export const builderExportAsPNG = createAction('builder/export-as-png');
export const builderExportAsSVG = createAction('builder/export-as-svg');
export const builderLoadNodemap = createAction('builder/load-nodemap');
export const builderSaveNodemap = createAction('builder/save-nodemap');
export const builderBuildInProgress = createAction<boolean>('builder/build-in-progress');
export const builderBuildAsModule = createAction<string | undefined>('builder/build-as-module');
export const builderBuildSelectionAsModule = createAction<string | undefined>(
  'builder/build-selection-as-module',
);
export const builderBuildAsWorkflow = createAction('builder/build-as-workflow');
export const builderCreateFolder = createAction<string>('builder/create-folder');
export const builderPackageWorkflow = createAction('builder/package-workflow');
export const builderBuildAndRun = createAction('builder/build-and-run');
export const builderBuildAndRunToModule = createAction<string>('builder/build-and-run-to-module');
export const builderBuildAndForceRunToModule = createAction<string>(
  'builder/build-and-force-run-to-module',
);
export const builderCleanBuildFolder = createAction('builder/clean-build-folder');
export const builderGetRemoteModules = createAction('builder/get-remote-modules');
export const builderResolveModuleSource = createAction<string>('builder/resolve-module-source');
export const builderUpdateModulesList = createAction<IModulesList>('builder/update-modules-list');
export const builderRunStarted = createAction<{ startedAt: number }>('builder/run-started');
export const builderRunFinished = createAction<{
  status: 'succeeded' | 'failed';
  finishedAt: number;
  error?: string;
}>('builder/run-finished');
export const builderCheckNodeDependencies = createAction<string>('builder/check-node-dependencies');
export const builderUpdateStatusText = createAction<string>('builder/update-status-text');
export const builderUpdateNodeInfo = createAction<string>('builder/update-node-info');
export const builderUpdateNodeInfoKey = createAction<Record<string, string[] | string>>(
  'builder/update-node-info-key',
);
export const builderUpdateNodeInfoName = createAction<string>('builder/update-node-info-name');
export const builderLogEvent = createAction<string>('builder/log-event');
export const builderAddLink = createAction<Record<string, any> | undefined>('builder/add-link');
export const builderNodeSelected = createAction<Node>('builder/node-selected');
export const builderNodeSelectedByID = createAction<string>('builder/node-selected-by-id');
export const builderNodeDeselected = createAction('builder/node-deselected');
export const builderOpenResultsFolder = createAction('builder/open-results-folder');
export const builderUpdateWorkdir = createAction<string>('builder/update-workdir');
export const builderLoadScene = createAction('builder/load-scene');
export const builderSaveScene = createAction('builder/save-scene');
export const builderSetModulesLoading = createAction<boolean>('builder/set-modules-loading');
export const builderSetTerminalMounted = createAction<boolean>('builder/set-terminal-mounted');
export const builderSetSelectedNodes = createAction<Node[]>('builder/set-selected-nodes');
export const builderOpenComposite = createAction<string>('builder/open-composite');
export const builderAddSceneTab = createAction<ISceneTab>('builder/add-scene-tab');
export const builderActivateSceneTab = createAction<string>('builder/activate-scene-tab');
export const builderCloseSceneTab = createAction<string>('builder/close-scene-tab');
export const builderSaveModuleScene = createAction('builder/save-module-scene');
export const builderForkModule = createAction<string>('builder/fork-module');
export const builderSetWorkflowParameters = createAction<Record<string, IWorkflowParameter>>(
  'builder/set-workflow-parameters',
);
export const builderBindNodeParam = createAction<{ keys: string[]; param: string }>(
  'builder/bind-node-param',
);
export const builderUnbindNodeParam = createAction<string[]>('builder/unbind-node-param');
export const builderUpdateWorkflowParameterReferences = createAction<{
  renames: Record<string, string>;
  removed: string[];
}>('builder/update-workflow-parameter-references');
