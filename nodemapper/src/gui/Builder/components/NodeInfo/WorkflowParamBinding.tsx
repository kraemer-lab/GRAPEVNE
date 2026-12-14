import LabelOutlinedIcon from '@mui/icons-material/LabelOutlined';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import React from 'react';

import { builderBindNodeParam, builderUnbindNodeParam } from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

interface Props {
  keys: string[];
  bound?: string;
}

const WorkflowParamBinding = ({ keys, bound }: Props) => {
  const dispatch = useAppDispatch();
  const parameters = useAppSelector((state) => state.builder.workflow_parameters);
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const names = Object.keys(parameters);

  const openMenu = (event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);

  return (
    <>
      {bound ? (
        <Tooltip title="Workflow parameter binding">
          <Chip
            id={`workflow-param-bind-${keys.join('-')}`}
            size="small"
            icon={<LabelOutlinedIcon />}
            label={bound}
            color="primary"
            variant="outlined"
            onClick={openMenu}
            sx={{ maxWidth: 160 }}
          />
        </Tooltip>
      ) : (
        <Tooltip title="Bind to workflow parameter">
          <IconButton
            id={`workflow-param-bind-${keys.join('-')}`}
            size="small"
            onClick={openMenu}
            sx={{ opacity: 0.65 }}
          >
            <LabelOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        {names.length === 0 && <MenuItem disabled>No workflow parameters</MenuItem>}
        {names.map((name) => (
          <MenuItem
            key={name}
            selected={name === bound}
            onClick={() => {
              dispatch(builderBindNodeParam({ keys, param: name }));
              setAnchorEl(null);
            }}
          >
            {name}
          </MenuItem>
        ))}
        {bound && (
          <MenuItem
            onClick={() => {
              dispatch(builderUnbindNodeParam(keys));
              setAnchorEl(null);
            }}
          >
            Unbind
          </MenuItem>
        )}
      </Menu>
    </>
  );
};

export default WorkflowParamBinding;
