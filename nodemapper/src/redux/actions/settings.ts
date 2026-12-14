import { createAction } from '@reduxjs/toolkit';

export const settingsSetDisplayModuleSettings = createAction<boolean>(
  'settings/set-display-module-settings',
);
export const settingsSetHideParamsInModuleInfo = createAction<boolean>(
  'settings/set-hide-params-in-module-info',
);
export const settingsSelectSnakemakeBackend = createAction<string>(
  'settings/select-snakemake-backend',
);
export const settingsSetEnvironmentVars = createAction<string>('settings/set-environment_vars');
export const settingsSetSnakemakeArgs = createAction<string>('settings/set-snakemake-args');
export const settingsSetRepositoryTarget = createAction<{}>('settings/set-repository-target');
export const settingsUpdateSettings = createAction<{}>('settings/update-settings');
export const settingsToggleDarkMode = createAction('settings/toggle-dark-mode');
export const settingsReadStoreConfig = createAction('settings/read-store-config');
export const settingsWriteStoreConfig = createAction('settings/write-store-config');
export const settingsSetLayoutDirection = createAction<string>('settings/set-layout-direction');
export const settingsSetEdgeType = createAction<string>('settings/set-edge-type');
export const settingsSetNodeSpacingX = createAction<number>('settings/set-node-spacing-x');
export const settingsSetNodeSpacingY = createAction<number>('settings/set-node-spacing-y');
export const settingsSetSnapToGrid = createAction<boolean>('settings/set-snap-to-grid');
