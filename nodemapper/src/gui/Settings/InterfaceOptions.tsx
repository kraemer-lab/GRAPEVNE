import React from 'react';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

import {
  settingsSetDisplayModuleSettings,
  settingsSetEdgeType,
  settingsSetHideParamsInModuleInfo,
  settingsSetLayoutDirection,
  settingsSetNodeSpacingX,
  settingsSetNodeSpacingY,
  settingsSetSnapToGrid,
} from 'redux/actions';

import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import SelectItem from './components/SelectItem';
import SliderItem from './components/SliderItem';

const InterfaceOptions = () => {
  const dispatch = useAppDispatch();

  const display_snap_to_grid = useAppSelector((state) => state.settings.snap_to_grid);
  const SetDisplaySnapToGrid = (value: boolean) => {
    dispatch(settingsSetSnapToGrid(value));
  };

  const display_module_settings = useAppSelector((state) => state.settings.display_module_settings);
  const SetDisplayModuleSettings = (value: boolean) => {
    dispatch(settingsSetDisplayModuleSettings(value));
    dispatch(settingsSetHideParamsInModuleInfo(!value));
  };

  const hide_params_in_module_info = useAppSelector(
    (state) => state.settings.hide_params_in_module_info,
  );
  const SetHideParamsInModuleInfo = (value: boolean) =>
    dispatch(settingsSetHideParamsInModuleInfo(value));

  const layout_direction = useAppSelector((state) => state.settings.layout_direction);
  const setLayoutDirection = (value: string) => {
    dispatch(settingsSetLayoutDirection(value));
  };

  const edge_type = useAppSelector((state) => state.settings.edge_type);
  const setEdgeType = (value: string) => {
    dispatch(settingsSetEdgeType(value));
  };

  const node_spacing_x = useAppSelector((state) => state.settings.node_spacing_x);
  const setNodeSpacingX = (value: number) => {
    dispatch(settingsSetNodeSpacingX(value));
  };

  const node_spacing_y = useAppSelector((state) => state.settings.node_spacing_y);
  const setNodeSpacingY = (value: number) => {
    dispatch(settingsSetNodeSpacingY(value));
  };

  return (
    <>
      <SelectItem
        id="settings_interface_layout_direction"
        label="Layout:"
        value={layout_direction}
        list={[
          { label: 'Left-to-right', value: 'LR' },
          { label: 'Top-down', value: 'TD' },
        ]}
        onChange={(e) => setLayoutDirection(e.target.value)}
      />
      <SelectItem
        id="settings_interface_edge_type"
        label="Connectors:"
        value={edge_type}
        list={[
          { label: 'Bezier', value: 'bezier' },
          { label: 'Smooth-step', value: 'smoothstep' },
          { label: 'Straight', value: 'straight' },
        ]}
        onChange={(e) => setEdgeType(e.target.value)}
      />
      <SliderItem
        id="settings_interface_node_spacing_x"
        label="Spacing (X):"
        value={node_spacing_x}
        min={1}
        max={300}
        step={1}
        valueLabelDisplay="auto"
        onChange={(e, value) => setNodeSpacingX(value as number)}
      />
      <SliderItem
        id="settings_interface_node_spacing_y"
        label="Spacing (Y):"
        value={node_spacing_y}
        min={1}
        max={100}
        step={1}
        valueLabelDisplay="auto"
        onChange={(e, value) => setNodeSpacingY(value as number)}
      />
      <FormGroup>
        <FormControlLabel
          control={
            <Checkbox
              id="display_snap_to_grid"
              checked={display_snap_to_grid}
              onChange={(e) => SetDisplaySnapToGrid(e.target.checked)}
            />
          }
          label="Snap to grid"
        />
        <FormControlLabel
          control={
            <Checkbox
              id="display_module_settings"
              checked={display_module_settings}
              onChange={(e) => SetDisplayModuleSettings(e.target.checked)}
            />
          }
          label="Display full module configuration"
        />
        <FormControlLabel
          control={
            <Checkbox
              id="hide_params_in_module_info"
              disabled={display_module_settings}
              checked={hide_params_in_module_info}
              onChange={(e) => SetHideParamsInModuleInfo(e.target.checked)}
            />
          }
          label="Compact parameter view"
        />
      </FormGroup>
    </>
  );
};

export default InterfaceOptions;
