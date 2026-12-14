import BuilderEngine from 'gui/Builder/components/BuilderEngine';
import { SceneToGraph } from 'NodeMap/scene/SceneGraph';

import {
  builderActivateSceneTab,
  builderAddSceneTab,
  builderBuildInProgress,
  builderGetRemoteModules,
  builderLogEvent,
  builderNodeSelected,
  builderResolveModuleSource,
  builderRunFinished,
  builderRunStarted,
  builderSetEdges,
  builderSetModulesLoading,
  builderSetNodes,
  builderSetWorkflowParameters,
  builderUpdateModulesList,
  builderUpdateNodeInfo,
  builderUpdateStatusText,
  builderUpdateWorkdir,
} from 'redux/actions';
import { IState } from 'redux/reducers';
import { IWorkflowParameter } from 'redux/types';

import { getNodeById, setNodeName, setNodeWorkflow } from 'gui/Builder/components/Flow';
import { ExportAsPNG, ExportAsSVG } from 'gui/Builder/components/Flow/Export';
import { Node } from 'NodeMap/scene/Flow';
import { Edge } from 'reactflow';

import { Query } from 'api';
import { IModulesList } from 'redux/reducers/builder';
import { IRepo } from 'redux/reducers/settings';

const builderAPI = window.builderAPI;

export const builderMiddleware = ({ getState, dispatch }) => {
  return (next) => {
    return (action) => {
      // action.type, action.payload
      if (action.type.split('/')[0] === 'builder') {
        console.log('Middleware [builder]: ', action);
      }
      const state = getState() as IState;
      switch (action.type) {
        case 'builder/build-as-module':
          BuildAs({
            query_name: 'builder/build-as-module',
            builder_api_fcn: builderAPI.BuildAsModule,
            build_path: action.payload || '',
            dispatchBool: dispatch,
            dispatchString: dispatch,
            snakemake_args: state.settings.snakemake_args,
            snakemake_backend: state.settings.snakemake_backend,
            environment_variables: state.settings.environment_variables,
            workflow_parameters: state.builder.workflow_parameters,
            localRepositories: LocalRepositoryRoots(state, state.builder.nodes),
            package_modules: false,
            publish: false,
            nodes: state.builder.nodes,
            edges: state.builder.edges,
          });
          break;

        case 'builder/build-selection-as-module':
          const selected_nodes = IsolateSelectedNodes(
            state.builder.nodes,
            state.builder.selected_nodes,
          );
          const selected_edges = IsolateSelectedNodeEdges(
            state.builder.nodes,
            state.builder.edges,
            selected_nodes,
          );
          BuildAs({
            query_name: 'builder/build-as-module',
            builder_api_fcn: builderAPI.BuildAsModule,
            build_path: action.payload || '',
            dispatchBool: dispatch,
            dispatchString: dispatch,
            snakemake_args: state.settings.snakemake_args,
            snakemake_backend: state.settings.snakemake_backend,
            environment_variables: state.settings.environment_variables,
            workflow_parameters: state.builder.workflow_parameters,
            localRepositories: LocalRepositoryRoots(state, selected_nodes),
            package_modules: false,
            publish: false,
            nodes: selected_nodes,
            edges: selected_edges,
          });
          break;

        case 'builder/build-as-workflow':
          BuildAs({
            query_name: 'builder/build-as-workflow',
            builder_api_fcn: builderAPI.BuildAsWorkflow,
            build_path: '', // temp location
            dispatchBool: dispatch,
            dispatchString: dispatch,
            snakemake_args: state.settings.snakemake_args,
            snakemake_backend: state.settings.snakemake_backend,
            environment_variables: state.settings.environment_variables,
            workflow_parameters: state.builder.workflow_parameters,
            localRepositories: LocalRepositoryRoots(state, state.builder.nodes),
            package_modules: false,
            publish: false,
            nodes: state.builder.nodes,
            edges: state.builder.edges,
          });
          break;

        case 'builder/package-workflow':
          BuildAs({
            query_name: 'builder/build-as-workflow',
            builder_api_fcn: builderAPI.BuildAsWorkflow,
            build_path: '', // temp location
            dispatchBool: dispatch,
            dispatchString: dispatch,
            snakemake_args: state.settings.snakemake_args,
            snakemake_backend: state.settings.snakemake_backend,
            environment_variables: state.settings.environment_variables,
            workflow_parameters: state.builder.workflow_parameters,
            localRepositories: [],
            package_modules: true,
            publish: true,
            nodes: state.builder.nodes,
            edges: state.builder.edges,
          });
          break;

        case 'builder/build-and-run':
          BuildAndRun({
            dispatch,
            dispatchBool: dispatch,
            dispatchString: dispatch,
            snakemake_args: state.settings.snakemake_args,
            snakemake_backend: state.settings.snakemake_backend,
            environment_variables: state.settings.environment_variables,
            workflow_parameters: state.builder.workflow_parameters,
            localRepositories: LocalRepositoryRoots(state, state.builder.nodes),
            nodes: state.builder.nodes,
            edges: state.builder.edges,
          });
          break;

        case 'builder/build-and-run-to-module':
          BuildAndRunToModule({
            nodename: action.payload,
            dispatch,
            dispatchBool: dispatch,
            dispatchString: dispatch,
            snakemake_args: state.settings.snakemake_args,
            snakemake_backend: state.settings.snakemake_backend,
            environment_variables: state.settings.environment_variables,
            workflow_parameters: state.builder.workflow_parameters,
            localRepositories: LocalRepositoryRoots(state, state.builder.nodes),
            nodes: state.builder.nodes,
            edges: state.builder.edges,
          });
          break;

        case 'builder/build-and-force-run-to-module':
          BuildAndForceRunToModule({
            nodename: action.payload,
            dispatch,
            dispatchBool: dispatch,
            dispatchString: dispatch,
            snakemake_args: state.settings.snakemake_args,
            snakemake_backend: state.settings.snakemake_backend,
            environment_variables: state.settings.environment_variables,
            workflow_parameters: state.builder.workflow_parameters,
            localRepositories: LocalRepositoryRoots(state, state.builder.nodes),
            nodes: state.builder.nodes,
            edges: state.builder.edges,
          });
          break;

        case 'builder/clean-build-folder':
          CleanBuildFolder({
            dispatchBool: dispatch,
            dispatchString: dispatch,
          });
          break;

        case 'builder/check-node-dependencies':
          CheckNodeDependencies({
            nodename: action.payload,
            nodes: state.builder.nodes,
            edges: state.builder.edges,
            dispatchNodeList: dispatch,
          });
          break;

        case 'builder/node-selected':
          NodeSelected({
            node: action.payload,
            dispatchString: dispatch,
          });
          break;

        case 'builder/node-selected-by-id':
          NodeSelectedByID({
            id: action.payload,
            nodes: state.builder.nodes,
            dispatchString: dispatch,
          });
          break;

        case 'builder/node-deselected':
          NodeDeselected(dispatch);
          break;

        case 'builder/update-node-info-key':
          UpdateNodeInfoKey({
            action: action,
            dispatch: dispatch,
            nodeinfo: JSON.parse(state.builder.nodeinfo),
            nodes: state.builder.nodes,
          });
          break;

        case 'builder/update-workflow-parameter-references':
          UpdateWorkflowParameterReferences({
            action,
            dispatch,
            nodes: state.builder.nodes,
          });
          break;

        case 'builder/bind-node-param':
          UpdateNodeParamBinding({
            action,
            dispatch,
            nodeinfo: JSON.parse(state.builder.nodeinfo),
            nodes: state.builder.nodes,
            param: (action.payload as { param?: string }).param,
          });
          break;

        case 'builder/unbind-node-param':
          UpdateNodeParamBinding({
            action,
            dispatch,
            nodeinfo: JSON.parse(state.builder.nodeinfo),
            nodes: state.builder.nodes,
          });
          break;

        case 'builder/update-node-info-name':
          UpdateNodeInfoName({
            action: action,
            dispatch: dispatch,
            nodeinfo: JSON.parse(state.builder.nodeinfo),
            nodes: state.builder.nodes,
          });
          break;

        case 'builder/get-remote-modules':
          GetRemoteModules({
            dispatchString: dispatch,
            dispatchBool: dispatch,
            dispatchModulesList: dispatch,
            repo: state.settings.repositories,
          });
          break;

        case 'builder/resolve-module-source':
          ResolveModuleSource({
            nodeId: action.payload,
            dispatch,
            state,
          });
          break;

        case 'builder/update-modules-list':
          UpdateModulesList(dispatch);
          break;

        case 'builder/update-status-text':
          UpdateStatusText({
            dispatch: dispatch,
            text: action.payload,
          });
          break;

        case 'builder/open-results-folder':
          OpenResultsFolder({
            workdir: state.builder.workdir,
          });
          break;

        case 'builder/create-folder':
          CreateFolder({
            folder: action.payload,
          });
          break;

        case 'builder/set-edges':
          SetEdges({
            edges: action.payload,
            edge_type: state.settings.edge_type,
            dispatch: dispatch,
          });
          break;

        case 'builder/load-scene':
          LoadScene({
            dispatchString: dispatch,
            dispatchNodeList: dispatch,
            dispatchEdgeList: dispatch,
            dispatchParameters: dispatch,
            modules: state.builder.modules_list as unknown as Record<string, unknown>[],
          });
          break;

        case 'builder/save-scene':
          SaveScene({
            dispatch: dispatch,
            nodes: state.builder.nodes,
            edges: state.builder.edges,
            parameters: state.builder.workflow_parameters,
          });
          break;

        case 'builder/save-module-scene':
          SaveModuleScene({ dispatch, state });
          break;

        case 'builder/fork-module':
          ForkModule({ dispatch, state, destinationRepo: action.payload });
          break;

        case 'builder/open-composite':
          OpenComposite({
            nodeId: action.payload,
            dispatch,
            state,
          });
          break;

        case 'builder/export-as-png':
          ExportAsPNG(state.builder.nodes);
          break;

        case 'builder/export-as-svg':
          ExportAsSVG(state.builder.nodes);
          break;

        default:
          break;
      }

      return next(action);
    };
  };
};

///////////////////////////////////////////////////////////////////////////////
// Middleware
///////////////////////////////////////////////////////////////////////////////

interface IPayloadRecord {
  payload: Query;
  type: string;
}

interface IPayloadString {
  payload: string;
  type: string;
}
type TPayloadString = (action: IPayloadString) => void;

interface IPayloadBool {
  payload: boolean;
  type: string;
}
type TPayloadBool = (action: IPayloadBool) => void;

interface IPayloadModulesList {
  payload: IModulesList;
  type: string;
}
type TPayloadModulesList = (action: IPayloadModulesList) => void;

interface IPayloadNodeList {
  payload: Node[];
  type: string;
}
type TPayloadNodeList = (action: IPayloadNodeList) => void;

interface IPayloadEdgeList {
  payload: Edge[];
  type: string;
}
type TPayloadEdgeList = (action: IPayloadEdgeList) => void;

interface IBuildAs {
  query_name: string;
  builder_api_fcn: (query: Query) => Promise<Query>;
  build_path: string;
  dispatchBool: TPayloadBool;
  dispatchString: TPayloadString;
  snakemake_args: string;
  snakemake_backend: string;
  environment_variables: string;
  package_modules: boolean;
  nodes: Node[];
  edges: Edge[];
  workflow_parameters: Record<string, unknown>;
  localRepositories: string[];
  publish: boolean;
}

const LocalRepositoryRoots = (state: IState, nodes: Node[]): string[] => {
  const configured = state.settings.repositories
    .filter((repository) => repository.active && repository.type === 'local')
    .map((repository) => repository.repo);
  const fromNodes = nodes
    .map((node) => {
      const entry = node.data.config as Record<string, unknown>;
      const repo = entry.repo as Record<string, unknown> | undefined;
      return repo?.type === 'local' ? repo.url : undefined;
    })
    .filter((value): value is string => typeof value === 'string');
  return [...new Set([...configured, ...fromNodes])];
};

const GraphPayload = (
  nodes: Node[],
  edges: Edge[],
  workflow_parameters: Record<string, unknown>,
  localRepositories: string[],
  publish: boolean,
): { content: Record<string, unknown>; localRepositories: string[] } => {
  const app = BuilderEngine.Instance;
  const build_nodes = nodes.filter((node) => node.type !== 'group');
  if (build_nodes.length === 0) throw new Error('Add at least one module before building.');
  if (
    build_nodes.some((node) => {
      const entry = node.data.config as Record<string, unknown>;
      return entry.source === undefined;
    })
  ) {
    throw new Error('Only v2 modules with an explicit source can be built.');
  }
  if (publish) {
    const local = build_nodes.find((node) => {
      const source = (node.data.config as Record<string, unknown>).source as
        | Record<string, unknown>
        | undefined;
      return source?.type !== 'github';
    });
    if (local) {
      throw new Error(
        `Publishing requires online modules. '${local.data.config.name}' uses a local repository.`,
      );
    }
  }
  return {
    content: app.GetSceneJSON(nodes, edges, workflow_parameters),
    localRepositories,
  };
};

const BuildAs = async ({
  query_name,
  builder_api_fcn,
  build_path,
  dispatchBool,
  dispatchString,
  snakemake_args,
  snakemake_backend,
  environment_variables,
  package_modules,
  nodes,
  edges,
  workflow_parameters,
  localRepositories,
  publish,
}: IBuildAs) => {
  dispatchString(builderUpdateStatusText('Building workflow...'));
  dispatchBool(builderBuildInProgress(true));
  const app = BuilderEngine.Instance;
  let payload: { content: Record<string, unknown>; localRepositories: string[] };
  try {
    payload = GraphPayload(nodes, edges, workflow_parameters, localRepositories, publish);
  } catch (error) {
    const detail = String(error);
    dispatchString(builderUpdateStatusText(`Build failed: ${detail}`));
    dispatchString(builderLogEvent(`Build failed: ${detail}`));
    dispatchBool(builderBuildInProgress(false));
    return;
  }
  const query: Query = {
    query: query_name,
    data: {
      format: 'Snakefile',
      content: payload.content,
      localRepositories: payload.localRepositories,
      publish: publish,
      targets: app.GetLeafNodeNames(nodes, edges),
      build_path: build_path,
      args: snakemake_args,
      backend: snakemake_backend,
      environment_variables: environment_variables,
      package_modules: package_modules,
    },
  };
  const callback = (result) => {
    if (result['returncode'] !== 0 && result['returncode'] !== undefined) {
      const detail = (result['data'] as Query)?.['stderr'] ?? 'Unknown build error.';
      dispatchString(builderUpdateStatusText(`Build failed: ${detail}`));
      dispatchString(builderLogEvent(`Build failed: ${detail}`));
      dispatchBool(builderBuildInProgress(false));
      return;
    }
    if (result['zip']) {
      const filename = String(
        (result['body'] as Record<string, unknown> | undefined)?.['filename'] ?? 'workflow.zip',
      );
      const element = document.createElement('a');
      element.setAttribute(
        'href',
        'data:application/zip;base64,' + encodeURIComponent(result['zip']),
      );
      element.setAttribute('download', filename);
      element.style.display = 'none';
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    } else {
      dispatchString(builderGetRemoteModules());
    }
    console.log({ query: query['query'], returncode: 0 });
    dispatchBool(builderBuildInProgress(false));
    dispatchString(builderUpdateStatusText(''));
  };
  callback(await builder_api_fcn(query));
};

interface IBuildAndRun {
  dispatch: any;
  dispatchBool: TPayloadBool;
  dispatchString: TPayloadString;
  snakemake_args: string;
  snakemake_backend: string;
  environment_variables: string;
  nodes: Node[];
  edges: Edge[];
  workflow_parameters: Record<string, unknown>;
  localRepositories: string[];
}

const BuildAndRun = async ({
  dispatch,
  dispatchBool,
  dispatchString,
  snakemake_args,
  snakemake_backend,
  environment_variables,
  nodes,
  edges,
  workflow_parameters,
  localRepositories,
}: IBuildAndRun) => {
  dispatchString(builderUpdateStatusText('Building workflow and launching a test run...'));
  dispatchBool(builderBuildInProgress(true));
  dispatch(builderRunStarted({ startedAt: Date.now() }));
  const app = BuilderEngine.Instance;
  let payload: { content: Record<string, unknown>; localRepositories: string[] };
  try {
    payload = GraphPayload(nodes, edges, workflow_parameters, localRepositories, false);
  } catch (error) {
    const detail = String(error);
    dispatchString(builderUpdateStatusText(`Build failed: ${detail}`));
    dispatchString(builderLogEvent(`Build failed: ${detail}`));
    dispatch(builderRunFinished({ status: 'failed', finishedAt: Date.now(), error: detail }));
    dispatchBool(builderBuildInProgress(false));
    return;
  }
  const query: Query = {
    query: 'builder/build-and-run',
    data: {
      format: 'Snakefile',
      content: payload.content,
      localRepositories: payload.localRepositories,
      targets: app.GetLeafNodeNames(nodes, edges),
      args: snakemake_args,
      backend: snakemake_backend,
      environment_variables: environment_variables,
    },
  };
  const callback = (content: Query) => {
    ReportResponse(content);
    if (content['returncode'] !== 0) {
      const detail =
        ((content['data'] as Record<string, unknown> | undefined)?.['stderr'] as string) ??
        ((content['body'] as Record<string, unknown> | undefined)?.['msg'] as string) ??
        'See the Log tab for details.';
      const firstLine =
        String(detail)
          .split('\n')
          .find((line) => line.trim()) ?? String(detail);
      dispatchString(builderUpdateStatusText(`Workflow run failed: ${firstLine}`));
      dispatchString(builderLogEvent(String(detail)));
      dispatch(builderRunFinished({ status: 'failed', finishedAt: Date.now(), error: firstLine }));
      dispatchBool(builderBuildInProgress(false));
      return;
    }
    if (content['body']['workdir'] === undefined) {
      console.error('Missing workdir in response: ', content);
      dispatchString(builderUpdateStatusText('Workflow response malformed.'));
      dispatch(builderRunFinished({ status: 'failed', finishedAt: Date.now() }));
      return;
    }
    dispatchString(builderUpdateWorkdir(content['body']['workdir'] as string));
    dispatchString(builderUpdateStatusText('Workflow complete.'));
    dispatch(builderRunFinished({ status: 'succeeded', finishedAt: Date.now() }));
    dispatchBool(builderBuildInProgress(false));
  };
  callback(await builderAPI.BuildAndRun(query));
};

interface IBuildAndRunToModule extends IBuildAndRun {
  nodename: string;
}

const BuildAndRunToModule = async ({
  nodename,
  dispatch,
  dispatchBool,
  dispatchString,
  snakemake_args,
  snakemake_backend,
  environment_variables,
  nodes,
  edges,
  workflow_parameters,
  localRepositories,
}: IBuildAndRunToModule) => {
  dispatchString(builderUpdateStatusText('Building workflow and launching a test run...'));
  dispatchBool(builderBuildInProgress(true));
  dispatch(builderRunStarted({ startedAt: Date.now() }));
  let payload: { content: Record<string, unknown>; localRepositories: string[] };
  try {
    payload = GraphPayload(nodes, edges, workflow_parameters, localRepositories, false);
  } catch (error) {
    const detail = String(error);
    dispatchString(builderUpdateStatusText(`Build failed: ${detail}`));
    dispatchString(builderLogEvent(`Build failed: ${detail}`));
    dispatch(builderRunFinished({ status: 'failed', finishedAt: Date.now(), error: detail }));
    dispatchBool(builderBuildInProgress(false));
    return;
  }
  const query: Query = {
    query: 'builder/build-and-run',
    data: {
      format: 'Snakefile',
      content: payload.content,
      localRepositories: payload.localRepositories,
      targets: [nodename],
      args: snakemake_args,
      backend: snakemake_backend,
      environment_variables: environment_variables,
    },
  };
  const callback = (content: Query) => {
    ReportResponse(content);
    if (content['returncode'] !== 0) {
      // Report error
      dispatchString(builderUpdateStatusText('Workflow run FAILED.'));
      dispatch(builderRunFinished({ status: 'failed', finishedAt: Date.now() }));
      dispatchBool(builderBuildInProgress(false));
      return;
    }
    dispatchString(builderUpdateWorkdir(content['body']['workdir'] as string));
    dispatch(builderRunFinished({ status: 'succeeded', finishedAt: Date.now() }));
    dispatchBool(builderBuildInProgress(false));
    dispatchString(builderUpdateStatusText('')); // Idle
  };
  callback(await builderAPI.BuildAndRun(query));
};

const BuildAndForceRunToModule = async ({
  nodename,
  dispatch,
  dispatchBool,
  dispatchString,
  snakemake_args,
  snakemake_backend,
  environment_variables,
  nodes,
  edges,
  workflow_parameters,
  localRepositories,
}: IBuildAndRunToModule) => {
  if (snakemake_args.indexOf('--force') === -1) {
    snakemake_args = snakemake_args.concat(' --force');
  }
  BuildAndRunToModule({
    nodename,
    dispatch,
    dispatchBool,
    dispatchString,
    snakemake_args,
    snakemake_backend,
    environment_variables,
    nodes,
    edges,
    workflow_parameters,
    localRepositories,
  });
};

interface ICleanBuildFolder {
  dispatchBool: TPayloadBool;
  dispatchString: TPayloadString;
}

const CleanBuildFolder = async ({ dispatchBool, dispatchString }: ICleanBuildFolder) => {
  dispatchBool(builderBuildInProgress(true));
  const query: Query = {
    query: 'builder/clean-build-folder',
    data: {
      format: 'Snakefile',
      content: {
        path: '', // Path set in builder package
      },
    },
  };
  const callback = (result) => {
    console.log(result);
    dispatchString(builderUpdateWorkdir(''));
    dispatchBool(builderBuildInProgress(false));
  };
  callback(await builderAPI.CleanBuildFolder(query));
};

interface ICheckNodeDependencies {
  nodename: string;
  nodes: Node[];
  edges: Edge[];
  dispatchNodeList: TPayloadNodeList;
}

const CheckNodeDependencies = async ({
  nodename,
  nodes,
  edges,
  dispatchNodeList,
}: ICheckNodeDependencies) => {
  const app = BuilderEngine.Instance;
  const node = app.getNodeByName(nodename, nodes);
  if (!node) return;
  const status = app.CheckNodeDependencies(node, edges);
  const data = {
    query: 'runner/check-node-dependencies',
    body: { status },
    returncode: status === 'ok' ? 0 : 1,
  };

  // Set node grey to indicate checking
  const node_type = app.getNodeType(node);
  const all_nodes = app.setNodeColor(node, 'rgb(192,192,192)', nodes);
  dispatchNodeList(builderSetNodes(all_nodes));

  switch (status) {
    case 'ok':
      dispatchNodeList(
        builderSetNodes(app.setNodeColor(node, BuilderEngine.GetModuleTypeColor(node_type), nodes)),
      );
      break;
    case 'missing':
      dispatchNodeList(builderSetNodes(app.setNodeColor(node, 'red', nodes)));
      break;
    default:
      data['returncode'] = -1;
      console.error('Unexpected response: ', data);
  }
  // Report query response for testing script
  console.log(data);
};

interface INodeSelected {
  node: Node;
  dispatchString: TPayloadString;
}

const NodeSelected = ({ node, dispatchString }: INodeSelected) => {
  const payload = {
    id: node.id,
    name: node.data.config.name,
    type: node.data.config.type,
    composite: node.data.config.composite ?? false,
    version: node.data.config.version,
    source: node.data.config.source,
    nodeparams: JSON.stringify(
      {
        ...(node.data.config.config.config ?? {}),
        docstring: node.data.config.docstring ?? node.data.config.description ?? '',
      },
      null,
      2,
    ),
  };
  // Open module parameters pane
  dispatchString(builderUpdateNodeInfo(JSON.stringify(payload)));
};

interface INodeSelectedByID {
  id: string;
  nodes: Node[];
  dispatchString: TPayloadString;
}

const NodeSelectedByID = ({ id, nodes, dispatchString }: INodeSelectedByID) => {
  const node = getNodeById(id, nodes) as Node;
  NodeSelected({ node, dispatchString });
};

interface INodeDeselectedDispatch {
  payload: string;
}
type TNodeDeselectedDispatch = (action: INodeDeselectedDispatch) => void;

const NodeDeselected = (dispatch: TNodeDeselectedDispatch) => {
  dispatch(builderUpdateNodeInfo(''));
};

interface IUpdateNodeInfoKey {
  action: IPayloadRecord;
  dispatch;
  nodeinfo;
  nodes: Node[];
}

const UpdateNodeInfoKey = ({ action, dispatch, nodeinfo, nodes }: IUpdateNodeInfoKey): void => {
  // Update field for node
  console.log('Middleware: UpdateNodeInfoKey');
  const node = getNodeById(nodeinfo.id, nodes) as Node;
  if (node !== null) {
    const workflow = JSON.parse(JSON.stringify(node.data.config.config.config));
    const keys = action.payload.keys as string[];
    const indexInto = (obj, indexlist, value) => {
      if (indexlist.length == 1) {
        obj[indexlist[0]] = value;
      } else {
        return indexInto(obj[indexlist[0]], indexlist.slice(1), value);
      }
    };
    indexInto(workflow, keys, action.payload.value);
    const newnodes = setNodeWorkflow(nodes, node.id, workflow);
    if (newnodes !== null) {
      dispatch(builderSetNodes(newnodes));
      const newnode = getNodeById(nodeinfo.id, newnodes);
      dispatch(builderNodeSelected(newnode));
    } else {
      console.error('Failed to update node workflow: ', nodeinfo, workflow);
    }
  } else {
    console.log('Node not found: ', nodeinfo);
  }
};

const UpdateWorkflowParameterReferences = ({
  action,
  dispatch,
  nodes,
}: {
  action: IPayloadRecord;
  dispatch;
  nodes: Node[];
}) => {
  const { renames, removed } = action.payload as {
    renames: Record<string, string>;
    removed: string[];
  };
  const rewrite = (config: Record<string, unknown>) => {
    for (const key of Object.keys(config)) {
      const value = config[key];
      if (key.startsWith(':') && value && typeof value === 'object') {
        const metadata = value as Record<string, unknown>;
        const param = metadata['param'];
        if (typeof param === 'string') {
          if (removed.includes(param)) delete metadata['param'];
          else if (renames[param]) metadata['param'] = renames[param];
        }
        if (Object.keys(metadata).length === 0) delete config[key];
      } else if (value && typeof value === 'object') {
        rewrite(value as Record<string, unknown>);
      }
    }
  };
  const updated = nodes.map((node) => {
    const newnode = JSON.parse(JSON.stringify(node)) as Node;
    const values = newnode.data.config.config.config;
    if (values) rewrite(values as Record<string, unknown>);
    return newnode;
  });
  dispatch(builderSetNodes(updated));
};

interface IUpdateNodeParamBinding {
  action: IPayloadRecord;
  dispatch;
  nodeinfo;
  nodes: Node[];
  param?: string;
}

const UpdateNodeParamBinding = ({
  action,
  dispatch,
  nodeinfo,
  nodes,
  param,
}: IUpdateNodeParamBinding): void => {
  const node = getNodeById(nodeinfo.id, nodes) as Node;
  if (!node) return;
  const keys =
    param !== undefined
      ? ((action.payload as { keys?: string[] }).keys ?? [])
      : (action.payload as unknown as string[]);
  if (keys.length === 0) return;
  const workflow = JSON.parse(JSON.stringify(node.data.config.config.config));
  const key = keys[keys.length - 1];
  let parent = workflow;
  for (const part of keys.slice(0, -1)) {
    parent = parent?.[part];
  }
  if (!parent || typeof parent !== 'object') return;
  const metadataKey = `:${key}`;
  const metadata = (parent[metadataKey] ?? {}) as Record<string, unknown>;
  if (param === undefined) {
    delete metadata.param;
    if (Object.keys(metadata).length === 0) delete parent[metadataKey];
    else parent[metadataKey] = metadata;
  } else {
    parent[metadataKey] = { ...metadata, param };
  }
  const newnodes = setNodeWorkflow(nodes, node.id, workflow);
  if (newnodes !== null) {
    dispatch(builderSetNodes(newnodes));
    const newnode = getNodeById(nodeinfo.id, newnodes);
    dispatch(builderNodeSelected(newnode));
  }
};

interface IUpdateNodeInfoName {
  action: IPayloadString;
  dispatch;
  nodeinfo;
  nodes: Node[];
}

const renameLinkTargets = (nodes: Node[], oldName: string, newName: string): Node[] => {
  const rename = (config: Record<string, unknown>) => {
    for (const key of Object.keys(config)) {
      const value = config[key];
      if (key.startsWith(':') && value && typeof value === 'object') {
        const link = (value as Record<string, unknown>)['link'];
        if (Array.isArray(link) && link[0] === oldName) link[0] = newName;
      } else if (value && typeof value === 'object') {
        rename(value as Record<string, unknown>);
      }
    }
  };
  return nodes.map((item) => {
    const newnode = JSON.parse(JSON.stringify(item)) as Node;
    const values = newnode.data.config.config.config as Record<string, unknown>;
    if (values) rename(values);
    return newnode;
  });
};

const UpdateNodeInfoName = ({ action, dispatch, nodeinfo, nodes }: IUpdateNodeInfoName): void => {
  // Update field for node
  console.log('Middleware: UpdateNodeInfoName');
  const builder = BuilderEngine.Instance;
  const node = getNodeById(nodeinfo.id, nodes) as Node;
  if (node !== null) {
    const oldName = node.data.config.name;
    const name = builder.EnsureUniqueName(action.payload, nodes);
    const newnodes = renameLinkTargets(setNodeName(nodes, node.id, name), oldName, name);
    if (newnodes !== null) {
      dispatch(builderSetNodes(newnodes));
      const newnode = getNodeById(nodeinfo.id, newnodes);
      dispatch(builderNodeSelected(newnode));
    } else console.error('Failed to update node name: ', nodeinfo, name);
  } else {
    console.log('Node not found: ', nodeinfo);
  }
};

interface IGetRemoteModules {
  dispatchString: TPayloadString;
  dispatchBool: TPayloadBool;
  dispatchModulesList: TPayloadModulesList;
  repo: IRepo[];
}

const GetRemoteModules = async ({
  dispatchString,
  dispatchBool,
  dispatchModulesList,
  repo,
}: IGetRemoteModules) => {
  // Backend check
  if (builderAPI === undefined) {
    console.error('builderAPI is undefined');
    return;
  }
  // Get list of remote modules
  dispatchString(builderUpdateStatusText('Loading modules...'));
  dispatchBool(builderSetModulesLoading(true));
  dispatchModulesList(builderUpdateModulesList([]));
  const query: Query = {
    query: 'builder/get-remote-modules',
    data: {
      format: 'Snakefile',
      content: {
        url: repo.filter((repo) => repo.active),
      },
    },
  };
  const callback = (content: Query) => {
    ReportResponse(content);
    if (content['returncode'] !== 0) {
      // Report error
      dispatchBool(builderSetModulesLoading(false));
      dispatchString(builderUpdateStatusText(content['body'] as string));
    } else {
      const modules_list = content['body'] as IModulesList;
      dispatchModulesList(builderUpdateModulesList(modules_list));
      dispatchBool(builderSetModulesLoading(false));
      dispatchString(builderUpdateStatusText('Modules loaded.'));
    }
  };
  callback(await builderAPI.GetRemoteModules(query));
};

const UpdateModulesList = (dispatch: TPayloadString) => {
  // Update list of modules - done in reducer
  dispatch(builderUpdateStatusText(''));
};

interface IResolveModuleSource {
  nodeId: string;
  dispatch: any;
  state: IState;
}

const ResolveModuleSource = async ({ nodeId, dispatch, state }: IResolveModuleSource) => {
  const node = getNodeById(nodeId, state.builder.nodes) as Node;
  if (!node) return;
  const entry = node.data.config as Record<string, any>;
  const source = entry.source as Record<string, any> | undefined;
  if (!source || source.type !== 'github') {
    dispatch(builderUpdateStatusText('Only remote GitHub modules can be updated.'));
    return;
  }

  dispatch(builderUpdateStatusText(`Resolving module source for ${entry.name}...`));
  try {
    const response = await builderAPI.ResolveModuleSource({
      query: 'builder/resolve-module-source',
      data: { source },
    });
    if (response['returncode'] !== 0) {
      const detail =
        ((response['data'] as Record<string, unknown> | undefined)?.['stderr'] as string) ??
        'Unable to resolve module source.';
      dispatch(builderUpdateStatusText(detail));
      return;
    }

    const body = response['body'] as {
      commit: string;
      ref: { kind: 'branch' | 'tag' | 'commit'; value: string };
    };
    if (!body.commit) {
      dispatch(builderUpdateStatusText('Repository did not return a commit.'));
      return;
    }

    const current = source.ref as { kind: string; value: string };
    if (current.kind === 'commit' && current.value === body.commit) {
      dispatch(builderUpdateStatusText(`${entry.name} is already up to date.`));
      return;
    }

    const updated = {
      ...node,
      data: {
        ...node.data,
        config: {
          ...entry,
          source: {
            ...source,
            ref: { kind: 'commit', value: body.commit },
          },
        },
      },
    } as Node;
    const nodes = state.builder.nodes.map((item) => (item.id === node.id ? updated : item));
    dispatch(builderSetNodes(nodes));
    dispatch(builderNodeSelected(updated));
    const verb = current.kind === 'commit' ? 'Updated' : 'Pinned';
    dispatch(builderUpdateStatusText(`${verb} ${entry.name} to ${body.commit.slice(0, 8)}.`));
  } catch (error) {
    dispatch(builderUpdateStatusText(`Unable to resolve module source: ${String(error)}`));
  }
};

interface IOpenResultsFolder {
  workdir: string;
}

// Open the current working directory with the native file explorer
const OpenResultsFolder = ({ workdir }: IOpenResultsFolder) => {
  builderAPI.OpenResultsFolder(workdir);
};

///////////////////////////////////////////////////////////////////////////////
// POST request handlers
///////////////////////////////////////////////////////////////////////////////

const ReportResponse = (content: Query) => {
  // Responses are output to the console for debugging
  // These are used in end-to-end tests to interrogate the state of actions
  console.log(content);
};

interface IUpdateStatusText {
  dispatch: TPayloadString;
  text: string;
}

const UpdateStatusText = ({ dispatch, text }: IUpdateStatusText) => {
  // Send a copy of the status text to the logger
  dispatch(builderLogEvent(text));
};

const CreateFolder = ({ folder }: { folder: string }) => {
  builderAPI.CreateFolder(folder);
};

interface ISetEdges {
  edges: Edge[];
  edge_type: string;
  dispatch: TPayloadEdgeList;
}

const SetEdges = ({ edges, edge_type, dispatch }: ISetEdges) => {
  // check that edges all use the currently selected edge type, otherwise update
  let updated = false;
  const new_edges = JSON.parse(JSON.stringify(edges));
  for (const edge of new_edges) {
    if (edge.type !== edge_type) {
      edge.type = edge_type;
      updated = true;
    }
  }
  if (updated) {
    console.log('(SetEdges) Updating edges to match edge type: ', edge_type);
    dispatch(builderSetEdges(new_edges));
  }
};

const ForkModule = async ({
  dispatch,
  state,
  destinationRepo,
}: {
  dispatch: any;
  state: IState;
  destinationRepo: string;
}) => {
  const tab = state.builder.tabs.find((item) => item.id === state.builder.activeTabId);
  if (!tab || !tab.source || !tab.readonly) return;
  dispatch(builderUpdateStatusText(`Forking ${tab.title}...`));
  try {
    const response = await builderAPI.ForkModule({
      query: 'builder/fork-module',
      data: {
        source: tab.source,
        repoRoot: tab.repoRoot,
        destinationRepo,
      },
    });
    if (response['returncode'] !== 0) {
      const detail =
        ((response['data'] as Record<string, unknown> | undefined)?.['stderr'] as string) ??
        'Unable to fork module.';
      dispatch(builderUpdateStatusText(detail));
      return;
    }
    const body = response['body'] as Record<string, unknown>;
    const scene = body['scene'] as Record<string, unknown> | undefined;
    if (!scene) {
      dispatch(builderUpdateStatusText('Forked module did not expose a scene.'));
      return;
    }
    const graph = SceneToGraph(
      scene,
      state.builder.modules_list as unknown as Record<string, any>[],
    );
    dispatch(
      builderAddSceneTab({
        id: tab.id,
        title: tab.title,
        parentId: tab.parentId,
        parentNodeId: tab.parentNodeId,
        readonly: false,
        nodes: graph.nodes,
        edges: graph.edges,
        source: body['source'] as Record<string, unknown>,
        repoRoot: body['repoRoot'] as string,
        parameters: graph.parameters,
      }),
    );
    dispatch(builderGetRemoteModules());
    dispatch(builderUpdateStatusText(`Forked ${tab.title} to ${destinationRepo}.`));
  } catch (error) {
    dispatch(builderUpdateStatusText(`Unable to fork module: ${String(error)}`));
  }
};

const SaveModuleScene = async ({ dispatch, state }: { dispatch: any; state: IState }) => {
  const tab = state.builder.tabs.find((item) => item.id === state.builder.activeTabId);
  if (!tab || !tab.source || tab.readonly) return;
  dispatch(builderUpdateStatusText(`Saving ${tab.title}...`));
  try {
    const scene = BuilderEngine.Instance.GetSceneJSON(
      state.builder.nodes,
      state.builder.edges,
      tab.parameters ?? {},
    );
    const response = await builderAPI.SaveModuleScene({
      query: 'builder/save-module-scene',
      data: {
        source: tab.source,
        repoRoot: tab.repoRoot,
        scene,
      },
    });
    if (response['returncode'] !== 0) {
      const detail =
        ((response['data'] as Record<string, unknown> | undefined)?.['stderr'] as string) ??
        'Unable to save module scene.';
      dispatch(builderUpdateStatusText(detail));
      return;
    }
    dispatch(builderUpdateStatusText(`Saved ${tab.title}.`));
  } catch (error) {
    dispatch(builderUpdateStatusText(`Unable to save module: ${String(error)}`));
  }
};

interface IOpenComposite {
  nodeId: string;
  dispatch: any;
  state: IState;
}

const OpenComposite = async ({ nodeId, dispatch, state }: IOpenComposite) => {
  const node = getNodeById(nodeId, state.builder.nodes);
  if (!node) return;
  const entry = node.data.config as Record<string, any>;
  const source = entry.source as Record<string, unknown> | undefined;
  if (!source) {
    dispatch(builderUpdateStatusText('This node has no module source to open.'));
    return;
  }

  const existing = state.builder.tabs.find(
    (tab) => tab.parentNodeId === nodeId && tab.parentId === state.builder.activeTabId,
  );
  if (existing) {
    dispatch(builderActivateSceneTab(existing.id));
    return;
  }

  dispatch(builderUpdateStatusText(`Opening ${entry.name}...`));
  try {
    const response = await builderAPI.GetModuleScene({
      query: 'builder/get-module-scene',
      data: {
        source,
        repoRoot: (entry.repo as Record<string, unknown> | undefined)?.url,
      },
    });
    if (response['returncode'] !== 0) {
      const detail =
        ((response['data'] as Record<string, unknown> | undefined)?.['stderr'] as string) ??
        'Unable to open module.';
      dispatch(builderUpdateStatusText(detail));
      return;
    }
    const body = response['body'] as Record<string, unknown>;
    const scene = body['scene'] as Record<string, unknown> | undefined;
    if (!scene || scene['schema_version'] !== 2) {
      dispatch(builderUpdateStatusText('Module did not expose a valid v2 scene.'));
      return;
    }
    const graph = SceneToGraph(
      scene,
      state.builder.modules_list as unknown as Record<string, any>[],
    );
    const tabId = `tab-${state.builder.activeTabId}-${nodeId}`;
    dispatch(
      builderAddSceneTab({
        id: tabId,
        title: String(entry.name),
        parentId: state.builder.activeTabId,
        parentNodeId: nodeId,
        readonly: source.type !== 'local',
        nodes: graph.nodes,
        edges: graph.edges,
        source,
        repoRoot: (entry.repo as Record<string, unknown> | undefined)?.url as string | undefined,
        parameters: graph.parameters,
      }),
    );
    dispatch(
      builderUpdateStatusText(
        source.type === 'local' ? `Opened ${entry.name}.` : `Opened ${entry.name} (read-only).`,
      ),
    );
  } catch (error) {
    dispatch(builderUpdateStatusText(`Unable to open module: ${String(error)}`));
  }
};

type TPayloadWorkflowParameters = (action: {
  payload: Record<string, IWorkflowParameter>;
  type: string;
}) => void;

interface ILoadScene {
  dispatchString: TPayloadString;
  dispatchNodeList: TPayloadNodeList;
  dispatchEdgeList: TPayloadEdgeList;
  dispatchParameters: TPayloadWorkflowParameters;
  modules: Record<string, unknown>[];
}

const LoadScene = ({
  dispatchString,
  dispatchNodeList,
  dispatchEdgeList,
  dispatchParameters,
  modules,
}: ILoadScene) => {
  const element = document.createElement('input');
  element.setAttribute('type', 'file');
  element.setAttribute('accept', '.json');
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  element.onchange = (e) => {
    const file = (e.target as HTMLInputElement).files[0];
    const reader = new FileReader();
    reader.onload = (e) => {
      const scene = JSON.parse(e.target.result as string);
      if (scene.schema_version === 2) {
        const graph = SceneToGraph(scene, modules as unknown as Record<string, any>[]);
        dispatchNodeList(builderSetNodes(graph.nodes));
        dispatchEdgeList(builderSetEdges(graph.edges));
        dispatchParameters(
          builderSetWorkflowParameters(graph.parameters as Record<string, IWorkflowParameter>),
        );
        dispatchString(builderUpdateStatusText('Scene loaded.'));
        return;
      }
      dispatchString(
        builderUpdateStatusText('Unsupported scene format. Only v2 scenes can be loaded.'),
      );
    };
    reader.readAsText(file);
  };
  document.body.removeChild(element);
};

interface ISaveScene {
  dispatch: TPayloadString;
  nodes: Node[];
  edges: Edge[];
  parameters: Record<string, unknown>;
}

const SaveScene = ({ dispatch, nodes, edges, parameters }: ISaveScene) => {
  const build_nodes = nodes.filter((node) => node.type !== 'group');
  const is_v2 = build_nodes.every((node) => {
    const entry = node.data.config as Record<string, unknown>;
    return entry.source !== undefined;
  });
  const scene = is_v2
    ? BuilderEngine.Instance.GetSceneJSON(nodes, edges, parameters)
    : {
        nodes: nodes,
        edges: edges,
      };
  const filename = 'scene.json';
  const element = document.createElement('a');
  element.setAttribute(
    'href',
    'data:text/plain;charset=utf-8,' + encodeURIComponent(JSON.stringify(scene, null, 2)),
  );
  element.setAttribute('download', filename);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
  dispatch(builderUpdateStatusText('Scene saved.'));
};

const IsolateSelectedNodes = (nodes: Node[], selected_nodes: Node[]): Node[] => {
  // Selection is empty
  if (selected_nodes.length === 0) {
    return [];
  }
  // Selection is a single group / sub-flow
  if (selected_nodes.length === 1 && selected_nodes[0].type === 'group') {
    // Return list of modules in the group
    const group = selected_nodes[0];
    const group_id = group.id;
    return nodes.filter((node) => {
      return node.parentId === group_id;
    });
  }
  // Selection contain modules only (no groups / sub-flows)
  if (selected_nodes.every((node) => node.type !== 'group')) {
    return selected_nodes;
  }
  // All other combinations --- reject
  alert('Selected nodes contain a mixture of modules and groups. Please select only modules.');
  return [];
};

const IsolateSelectedNodeEdges = (nodes: Node[], edges: Edge[], selected_nodes: Node[]): Edge[] => {
  const selected_node_ids = selected_nodes.map((node) => node.id);
  return edges.filter((edge) => {
    return selected_node_ids.includes(edge.source) && selected_node_ids.includes(edge.target);
  });
};
