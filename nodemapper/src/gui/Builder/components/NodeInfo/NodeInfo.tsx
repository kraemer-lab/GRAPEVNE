import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import React from 'react';
import * as styles from './../Flow/styles.module.css';
import ResizeHandle from './../ResizeHandle';
import HighlightedJSON from './HighlightedJSON';

import { useEffect, useState } from 'react';
import { Panel, PanelGroup } from 'react-resizable-panels';
import { builderResolveModuleSource } from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

interface DocStringProps {
  docstring: string;
}

const DocString = (props: DocStringProps) => {
  /*
   * Docstring rendering
   *
   * Apply custom styling to docstring
   */
  return (
    <Box
      className="docstring"
      sx={{
        flex: '0 0 auto',
        flexGrow: 1,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'top',
        whiteSpace: 'pre-wrap', // preserves newlines in docstring
        borderColor: '#ffffff',
      }}
    >
      <Typography>{props.docstring}</Typography>
    </Box>
  );
};

const NodeInfo = () => {
  const dispatch = useAppDispatch();
  const [nodeId, setNodeId] = useState('');
  const [source, setSource] = useState<Record<string, any> | undefined>(undefined);
  const [nodeparams, setNodeparams] = useState('');
  const [docstring, setDocstring] = useState('');
  const nodeinfo = useAppSelector((state) => state.builder.nodeinfo);
  const readOnly = useAppSelector((state) => {
    const tab = state.builder.tabs.find((item) => item.id === state.builder.activeTabId);
    return tab?.readonly ?? false;
  });

  useEffect(() => {
    if (nodeinfo === '') {
      setNodeId('');
      setSource(undefined);
      setNodeparams('');
    } else {
      const info = JSON.parse(nodeinfo);
      setNodeId(info.id);
      setSource(info.source);
      // Extricate docstring from codesnippet
      const nodeparamsObj = JSON.parse(info.nodeparams);
      setDocstring(nodeparamsObj.docstring);
      delete nodeparamsObj.docstring;
      setNodeparams(JSON.stringify(nodeparamsObj));
    }
  }, [nodeinfo]);

  const remoteSource = source?.type === 'github';
  const sourceRef = source?.ref as { kind: string; value: string } | undefined;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        height: '100%',
        overflow: 'clip',
      }}
    >
      {source && (
        <Box
          sx={{
            flex: '0 0 auto',
            p: 1,
            borderBottom: 1,
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
          }}
        >
          <Typography variant="subtitle2">Module source</Typography>
          <Typography variant="caption">
            {remoteSource ? `${source.repo}/${source.path}` : source.repo}
          </Typography>
          {sourceRef && (
            <Typography variant="caption">
              Ref: {sourceRef.kind}:{sourceRef.value}
            </Typography>
          )}
          {remoteSource && (
            <Button
              id="btnResolveModuleSource"
              size="small"
              variant="outlined"
              disabled={readOnly}
              onClick={() => dispatch(builderResolveModuleSource(nodeId))}
              sx={{ alignSelf: 'flex-start', mt: 0.5 }}
            >
              {sourceRef?.kind === 'commit' ? 'Check for updates' : 'Pin to current commit'}
            </Button>
          )}
        </Box>
      )}
      <PanelGroup direction="vertical">
        {docstring !== undefined && docstring !== null && docstring !== '' && (
          <>
            <Panel
              className={styles.Panel}
              order={0}
              defaultSize={40}
              collapsible={true}
              style={{
                overflowY: 'auto',
              }}
            >
              <DocString docstring={docstring} />
            </Panel>
            <ResizeHandle orientation="horizontal" />
          </>
        )}
        <Panel
          className={styles.Panel}
          order={1}
          style={{
            overflowY: 'auto',
          }}
        >
          <HighlightedJSON nodeid={JSON.parse(nodeinfo).id} json={nodeparams} />
        </Panel>
      </PanelGroup>
    </Box>
  );
};

export default NodeInfo;
