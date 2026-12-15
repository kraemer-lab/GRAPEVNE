import Box from '@mui/material/Box';
import React from 'react';
import NodeInfo from './NodeInfo';

import {
  builderCheckNodeDependencies,
  builderOpenComposite,
  builderUpdateNodeInfoName,
} from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

import { useTheme } from '@mui/material';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import TextField from '@mui/material/TextField';

interface ExpandProps {
  nodeinfo: Record<string, unknown>;
}

interface ValidateButtonProps {
  nodename: string;
}

const ValidateButton = (props: ValidateButtonProps) => {
  const dispatch = useAppDispatch();

  const btnValidate = () => {
    dispatch(builderCheckNodeDependencies(props.nodename));
  };

  return (
    <Button
      id="btnBuilderValidate"
      className="btn"
      onClick={btnValidate}
      variant="outlined"
      size="small"
    >
      Validate
    </Button>
  );
};

const OpenCompositeButton = (props: ExpandProps) => {
  const dispatch = useAppDispatch();
  const nodeinfo = props.nodeinfo;
  if (!nodeinfo.composite) return null;
  return (
    <Button
      id="btnBuilderOpenComposite"
      className="btn"
      onClick={() => dispatch(builderOpenComposite(String(nodeinfo.id)))}
      variant="contained"
      size="small"
    >
      Open module
    </Button>
  );
};

const NodeInfoRenderer = () => {
  const dispatch = useAppDispatch();
  const nodeinfoStr = useAppSelector((state) => state.builder.nodeinfo);
  const activeTab = useAppSelector((state) =>
    state.builder.tabs.find((tab) => tab.id === state.builder.activeTabId),
  );
  const readOnly = activeTab?.readonly ?? false;
  const theme = useTheme();

  if (!nodeinfoStr) return null;
  const nodeinfo = JSON.parse(nodeinfoStr);
  if (Object.keys(nodeinfo).length === 0) return null;

  const SetNodeName = (name: string) => {
    if (name && name !== nodeinfo.name) dispatch(builderUpdateNodeInfoName(name));
  };

  return (
    <Box
      key={'nodeinfo-' + nodeinfo.id} // ensures render defaults are reset when node is changed
      sx={{
        display: 'flex',
        width: '100%',
        height: '100%',
        flexFlow: 'column',
      }}
    >
      <Box
        sx={{
          flex: '0 0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <TextField
          fullWidth
          variant="standard"
          size="small"
          sx={{
            mt: 0.5,
            ml: 0.75,
            input: {
              fontWeight: 'bold',
              color: theme.palette.primary.main,
            },
          }}
          slotProps={{
            input: {
              disableUnderline: true,
            },
          }}
          value={nodeinfo.name}
          disabled={readOnly}
          onChange={(elem) => {
            SetNodeName(elem.target.value);
          }}
        />
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'row',
            gap: 0.75,
          }}
        >
          <ValidateButton nodename={nodeinfo.name} />
          <OpenCompositeButton nodeinfo={nodeinfo} />
        </Box>
      </Box>
      <Divider />
      <Box
        sx={{
          flex: '1 1 auto',
          overflowY: 'auto',
        }}
      >
        <NodeInfo />
      </Box>
    </Box>
  );
};

export default NodeInfoRenderer;
