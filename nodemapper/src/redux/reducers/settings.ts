import { createReducer } from '@reduxjs/toolkit';
import * as actions from '../actions';
import { IModulesListRepo } from './builder';

export interface IRepo {
  active: boolean;
  type: string;
  label: string;
  listing_type: IModulesListRepo['listing_type'];
  repo: string;
}

export interface ISettingsState {
  // Settings
  repositories: IRepo[];
  snakemake_backend: string;
  snakemake_args: string;
  environment_variables: string;
  display_module_settings: boolean;
  hide_params_in_module_info: boolean;
  dark_mode: boolean;
  layout_direction: string;
  edge_type: string;
  node_spacing_x: number;
  node_spacing_y: number;
  snap_to_grid: boolean;
}

// State
const settingsStateInit: ISettingsState = {
  // Settings
  repositories: [
    // Default - should be overwritten by local state
    {
      active: true,
      type: 'github', // local | github
      label: 'GRAPEVNE modules',
      listing_type: 'DirectoryListing',
      repo: 'kraemer-lab/grapevne-modules',
    },
  ],
  snakemake_backend: 'builtin', // builtin | system
  snakemake_args: '--cores 1 --use-conda',
  environment_variables: '',
  display_module_settings: false,
  hide_params_in_module_info: true,
  dark_mode: false,
  layout_direction: 'LR',
  edge_type: 'bezier',
  node_spacing_x: 150,
  node_spacing_y: 50,
  snap_to_grid: true,
};

// Nodemap
const settingsReducer = createReducer(settingsStateInit, (settings) => {
  settings
    .addCase(actions.settingsSetRepositoryTarget, (state, action) => {
      state.repositories = action.payload as IRepo[];
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetSnakemakeArgs, (state, action) => {
      state.snakemake_args = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetDisplayModuleSettings, (state, action) => {
      state.display_module_settings = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetHideParamsInModuleInfo, (state, action) => {
      state.hide_params_in_module_info = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSelectSnakemakeBackend, (state, action) => {
      state.snakemake_backend = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetEnvironmentVars, (state, action) => {
      state.environment_variables = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsUpdateSettings, (state, action) => {
      const local_config = action.payload as Record<string, unknown>;
      for (const key in local_config) {
        state[key] = local_config[key];
      }
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsToggleDarkMode, (state, action) => {
      state.dark_mode = !state.dark_mode;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetLayoutDirection, (state, action) => {
      state.layout_direction = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetEdgeType, (state, action) => {
      state.edge_type = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetNodeSpacingX, (state, action) => {
      state.node_spacing_x = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetNodeSpacingY, (state, action) => {
      state.node_spacing_y = action.payload;
      console.info('[Reducer] ' + action.type);
    })
    .addCase(actions.settingsSetSnapToGrid, (state, action) => {
      state.snap_to_grid = action.payload;
      console.info('[Reducer] ' + action.type);
    });
});

export default settingsReducer;
