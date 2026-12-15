import React from 'react';

import Canvas from './components/Canvas';
import NodeInfoRenderer from './components/NodeInfo/NodeInfoRenderer';
import RepoBrowser from './components/RepoBrowser';

import { Group, Panel } from 'react-resizable-panels';
import * as styles from './components/Flow/styles.module.css';
import ResizeHandle from './components/ResizeHandle';

import { Box } from '@mui/material';
import { useAppSelector } from 'redux/store/hooks';
import { ConfigPaneDisplay } from 'redux/types';

/**
 * Main display body for the Builder application.
 *
 * Divides the main display into three sections:
 * 1. Left (repository browser)
 * 2. Central (workflow graph)
 * 3. Right (configuration pane)
 */
const MainBody = () => {
  const configPaneOpen = useAppSelector((state) => state.builder.config_pane_display);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Group orientation="horizontal">
        <Panel className={styles.Panel} defaultSize="25%" collapsible={true}>
          <Box
            sx={{
              overflowY: 'auto',
              flexDirection: 'column',
              justifyContent: 'flex-start',
              alignSelf: 'flex-start',
              width: '100%',
              height: '100%',
            }}
          >
            <RepoBrowser />
          </Box>
        </Panel>
        <ResizeHandle orientation="vertical" />

        <Panel defaultSize={configPaneOpen === ConfigPaneDisplay.None ? '75%' : '50%'}>
          <Canvas />
        </Panel>

        {configPaneOpen !== ConfigPaneDisplay.None && (
          <>
            <ResizeHandle orientation="vertical" />
            <Panel defaultSize="30%" collapsible={true}>
              <NodeInfoRenderer />
            </Panel>
          </>
        )}
      </Group>
    </Box>
  );
};

export default MainBody;
