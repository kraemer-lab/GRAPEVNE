import React from 'react';

import { useAppSelector } from 'redux/store/hooks';
import HighlightJSON from './HighlightJSON';

import { Theme, ThemeProvider, createTheme } from '@mui/material/styles';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import type {} from '@mui/x-tree-view/themeAugmentation';

import Box from '@mui/material/Box';

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    key: true;
    struct: true;
  }
}

export const parametersTheme = (theme: Theme) =>
  createTheme({
    ...theme,
    palette: {
      ...theme.palette,
      mode: theme.palette.mode,
    },
    components: {
      ...theme.components,
      MuiTreeItem: {
        ...theme.components?.MuiTreeItem,
        styleOverrides: {
          content: {
            padding: '0px',
          },
          iconContainer: {
            display: 'none',
          },
          label: {
            padding: '0px',
            color: theme.palette.text.secondary,
            fontWeight: 'bold',
          },
        },
      },
      MuiTypography: {
        ...theme.components?.MuiTypography,
        variants: [
          {
            props: { variant: 'key' },
            style: {
              color: theme.palette.text.secondary,
              marginRight: '0.5rem',
              fontWeight: 'normal',
            },
          },
        ],
      },
      MuiIconButton: {
        ...theme.components?.MuiIconButton,
        styleOverrides: {
          root: {
            color: theme.palette.primary.main,
          },
        },
      },
    },
  });

interface HighlightedJSONProps {
  nodeid: string;
  json: string;
}

const HighlightedJSON = (props: HighlightedJSONProps) => {
  const display_module_settings = useAppSelector((state) => state.settings.display_module_settings);
  const readOnly = useAppSelector((state) => {
    const tab = state.builder.tabs.find((item) => item.id === state.builder.activeTabId);
    return tab?.readonly ?? false;
  });

  // Parse JSON string
  const json_str: string = props.json;
  if (json_str === '' || json_str === undefined || json_str === JSON.stringify({}))
    return <Box className="json"></Box>;
  const json = JSON.parse(json_str);

  const concertinaIfHierarchicalModule = (json) => {
    if (display_module_settings) return Array.from({ length: 999 }, (_, i) => i.toString());
    if (json === undefined) return [];
    const jsonConfig = json['config'];
    if (jsonConfig === undefined) return [];
    // Check for hierarchical module
    for (const key in jsonConfig) {
      if (jsonConfig[key] != undefined && jsonConfig[key]['snakefile'] !== undefined) {
        return [];
      }
    }
    // Non-hierarchical module, expand all
    return Array.from({ length: 999 }, (_, i) => i.toString());
  };

  // Render the JSON tree
  return (
    <Box className="json" sx={{ p: 0.25 }}>
      <ThemeProvider theme={parametersTheme}>
        <SimpleTreeView defaultExpandedItems={concertinaIfHierarchicalModule(json)}>
          <HighlightJSON
            keylist={[]}
            json={json}
            nodeid={props.nodeid}
            readOnly={readOnly}
          />
        </SimpleTreeView>
      </ThemeProvider>

    </Box>
  );
};

export default HighlightedJSON;
