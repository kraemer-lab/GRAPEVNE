import { IState } from 'redux/reducers';

import { StoreRepositories } from './settings';

const state = {
  settings: {
    repositories: [],
    snakemake_backend: 'builtin',
    snakemake_args: '--cores 1',
    environment_variables: '',
    display_module_settings: false,
    hide_params_in_module_info: true,
    dark_mode: false,
    layout_direction: 'LR',
    edge_type: 'bezier',
    node_spacing_x: 150,
    node_spacing_y: 50,
    snap_to_grid: true,
  },
} as unknown as IState;

test('persists repository changes with the rest of the settings', async () => {
  const StoreWriteConfig = jest.fn().mockResolvedValue({});
  const repositories = [
    {
      active: true,
      type: 'local',
      label: 'Local modules',
      listing_type: 'DirectoryListing' as const,
      repo: '/tmp/modules',
    },
  ];

  await StoreRepositories(state, repositories, { StoreWriteConfig });

  expect(StoreWriteConfig).toHaveBeenCalledWith({
    ...state.settings,
    repositories,
  });
});
