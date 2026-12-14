import { Query } from 'api';
import { builderSetEdges, settingsUpdateSettings } from 'redux/actions';
import { IState } from 'redux/reducers';

const settingsAPI = window.settingsAPI;

export const settingsMiddleware = ({ getState, dispatch }) => {
  return (next) => {
    return (action) => {
      // action.type, action.payload
      if (action.type.split('/')[0] === 'settings') {
        console.log('Middleware [settings]: ', action);
      }
      const state = getState() as IState;
      switch (action.type) {
        case 'settings/set-edge-type':
          SetEdgeType(action.payload, state.settings.edge_type, state.builder.edges, dispatch);
          break;
        case 'settings/read-store-config':
          ReadStoreConfig(dispatch);
          break;
        case 'settings/write-store-config':
          WriteStoreConfig(state.settings);
          break;
        case 'settings/set-repository-target':
          StoreRepositories(state, action.payload as IState['settings']['repositories']);
          break;
        default:
          break;
      }
      return next(action);
    };
  };
};

const SetEdgeType = (new_edge_type: string, current_edge_type: string, edges, dispatch) => {
  console.log('SetEdgeType: ', new_edge_type, current_edge_type);
  if (new_edge_type === current_edge_type) return;

  const new_edges = JSON.parse(JSON.stringify(edges));
  for (const edge of new_edges) {
    if (edge.type !== new_edge_type) {
      edge.type = new_edge_type;
    }
  }
  console.log('(SetEdgeType) Updating edges to match edge type: ', new_edge_type);
  dispatch(builderSetEdges(new_edges));
};

interface IPayloadRecord {
  payload: Query;
  type: string;
}
type TPayloadRecord = (action: IPayloadRecord) => void;

export const StoreRepositories = async (
  state: IState,
  repositories: IState['settings']['repositories'],
  api: Pick<typeof settingsAPI, 'StoreWriteConfig'> | undefined = settingsAPI,
): Promise<void> => {
  if (!api) return;
  await api.StoreWriteConfig({
    ...state.settings,
    repositories,
  });
};

const WriteStoreConfig = async (state) => {
  if (settingsAPI === undefined) return;
  settingsAPI.StoreWriteConfig({
    repositories: state.repositories,
    snakemake_backend: state.snakemake_backend,
    snakemake_args: state.snakemake_args,
    environment_variables: state.environment_variables,
    display_module_settings: state.display_module_settings,
    dark_mode: state.dark_mode,
    layout_direction: state.layout_direction,
    edge_type: state.edge_type,
    node_spacing_x: state.node_spacing_x,
    node_spacing_y: state.node_spacing_y,
    snap_to_grid: state.snap_to_grid,
    hide_params_in_module_info: state.hide_params_in_module_info,
  });
};

// Read persistent state from electron frontend
export const ReadStoreConfig = async (dispatch: TPayloadRecord): Promise<void> => {
  if (settingsAPI === undefined) return;
  let local_config = {};
  try {
    local_config = await settingsAPI.StoreReadConfig();
  } catch (error) {
    console.log('Error reading local config: ', error);
    return;
  }
  const config = local_config as Record<string, unknown>;
  const repositories = Array.isArray(config.repositories)
    ? (config.repositories as Array<Record<string, unknown>>)
    : [];

  // One-way migration: replace the legacy v1 default with the v2 repository.
  const migrated = repositories.map((repo) =>
    repo.repo === 'kraemer-lab/vneyard'
      ? { ...repo, label: 'GRAPEVNE modules', repo: 'kraemer-lab/grapevne-modules' }
      : repo,
  );
  let changed = false;
  if (migrated.some((repo, index) => repo !== repositories[index])) {
    config.repositories = migrated;
    changed = true;
  }
  for (const key of [
    'workflow_alerts',
    'vneyard_url',
    'conda_backend',
    'package_modules_in_workflow',
  ]) {
    if (key in config) {
      delete config[key];
      changed = true;
    }
  }
  if (changed) {
    // Purge removed/legacy fields from disk, including obsolete plaintext SMTP settings.
    await settingsAPI.StoreWriteConfig(config);
  }

  const devRepo = window.envAPI?.devRepo;
  if (devRepo) {
    const current = Array.isArray(config.repositories)
      ? (config.repositories as Array<Record<string, unknown>>)
      : repositories;
    if (!current.some((repo) => repo.repo === devRepo)) {
      config.repositories = [
        ...current,
        {
          active: true,
          type: 'local',
          label: 'Local dev',
          listing_type: 'DirectoryListing',
          repo: devRepo,
        },
      ];
    }
  }
  dispatch(settingsUpdateSettings(config));
};
