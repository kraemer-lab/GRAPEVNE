import React from 'react';

import { ThemeProvider, createTheme } from '@mui/material/styles';
import { ErrorBoundary } from 'react-error-boundary';
import { builderGetRemoteModules } from 'redux/actions';
import { ReadStoreConfig } from 'redux/middleware/settings';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';
import { errorHandler } from './ErrorHandling/Error';

import Navigation from './Navigation';
import { buildThemeOptions } from './theme';

// Startup
let started = false;
const startup = (dispatch) => {
  started = true;
  ReadStoreConfig(dispatch).finally(() => {
    // Runs irrespective of return status of store read, but must wait for it to complete
    dispatch(builderGetRemoteModules());
  });
};

const App = () => {
  const dispatch = useAppDispatch();
  if (!started) startup(dispatch);
  const dark_mode = useAppSelector((state) => state.settings.dark_mode);

  const themeOptions = buildThemeOptions(dark_mode);

  const theme = createTheme(themeOptions);

  return (
    <ThemeProvider theme={theme}>
      <ErrorBoundary
        fallbackRender={errorHandler}
        onReset={(details) => {
          console.log('reset', details);
        }}
      >
        <Navigation />
      </ErrorBoundary>
    </ThemeProvider>
  );
};
export default App;
