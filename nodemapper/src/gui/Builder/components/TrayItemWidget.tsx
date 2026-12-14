import styled from '@emotion/styled';
import * as React from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { IModulesListEntry } from 'redux/reducers/builder';

export const wranglename = (name: string) => {
  return name.replace(/ /g, '_').replace(/\(/g, '_').replace(/\)/g, '_').toLowerCase();
};

export const faint = (color: string, amount: number) => {
  const parseColor = (c: string) => parseInt(c, 16);
  const r = parseColor(color.substring(1, 3));
  const g = parseColor(color.substring(3, 5));
  const b = parseColor(color.substring(5, 7));
  return `rgba(${r},${g},${b},${amount})`;
};

export const Tray = styled.div<{ color: string }>`
  color: ${(p) => faint(p.color, 0.95)};
  padding: 8px 10px;
  border: solid 1px ${(p) => faint(p.color, 0.35)};
  border-left: solid 3px ${(p) => faint(p.color, 0.85)};
  border-radius: 6px;
  margin-bottom: 6px;
  cursor: grab;
  background: ${(p) => faint(p.color, 0.035)};
  transition:
    background 120ms ease,
    border-color 120ms ease;

  &:hover {
    background: ${(p) => faint(p.color, 0.08)};
    border-color: ${(p) => faint(p.color, 0.6)};
  }
`;

export interface TrayItemWidgetProps {
  model: IModulesListEntry;
  color?: string;
  name: string;
}

export const TrayItemWidget = (props: TrayItemWidgetProps) => {
  return (
    <Tooltip title={props.model.description ?? props.model.title ?? props.name} placement="right">
      <Tray
        id={'modulelist-' + wranglename(props.name)}
        className="tray-item"
        color={props.color ?? '#6b7280'}
        draggable={true}
        onDragStart={(event) => {
          event.dataTransfer.setData('flow-diagram-node', JSON.stringify(props.model));
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'inherit' }} noWrap>
              {props.name}
            </Typography>
            <Typography variant="caption" sx={{ color: 'inherit', opacity: 0.72 }} noWrap>
              {props.model.org ?? props.model.type}
              {props.model.version ? ` · v${props.model.version}` : ''}
            </Typography>
          </Box>
          {props.model.composite && (
            <Chip label="composite" size="small" variant="outlined" sx={{ height: 20 }} />
          )}
        </Box>
      </Tray>
    </Tooltip>
  );
};
