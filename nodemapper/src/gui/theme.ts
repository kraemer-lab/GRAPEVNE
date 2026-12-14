import { ThemeOptions } from '@mui/material/styles';

export const nodeColors = {
  source: '#3f8f5f',
  module: '#2f6f9f',
  connector: '#4a9e8f',
  terminal: '#7a5aa6',
  disabled: '#8b8c89',
  unknown: '#6b7280',
};

export const parameterColors = {
  string: '#0e7569',
  number: '#7b4bb7',
  boolean: '#a34b72',
  file: '#4f6f8f',
  folder: '#4f6f8f',
  select: '#8a6a20',
};

export const buildThemeOptions = (darkMode: boolean): ThemeOptions => ({
  palette: {
    mode: darkMode ? 'dark' : 'light',
    primary: { main: '#0E7569' },
    secondary: { main: '#DCEBE7' },
    background: darkMode
      ? { default: '#121616', paper: '#1b2221' }
      : { default: '#f3f6f5', paper: '#ffffff' },
    divider: darkMode ? 'rgba(255,255,255,0.12)' : 'rgba(15, 55, 48, 0.12)',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
    h4: { fontWeight: 600, letterSpacing: '-0.02em' },
    h5: { fontWeight: 600, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500 },
    button: { textTransform: 'none', fontWeight: 500 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 6, paddingInline: 14 },
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: {
          borderColor: darkMode ? 'rgba(255,255,255,0.12)' : 'rgba(15, 55, 48, 0.12)',
        },
      },
    },
    MuiTextField: {
      defaultProps: { size: 'small' },
    },
    MuiSelect: {
      defaultProps: { size: 'small' },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 10 },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: 3 },
      },
    },
    MuiTab: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: { textTransform: 'none', minHeight: 40 },
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          '&[style*="opacity: 0"]': {
            pointerEvents: 'none',
          },
        },
      },
    },
  },
});
