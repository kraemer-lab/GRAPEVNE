import TextField from '@mui/material/TextField';
import React from 'react';

import FormRow from 'components/layout/FormRow';
import { settingsSetEnvironmentVars } from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

const EnvironmentOptions = () => {
  const dispatch = useAppDispatch();
  const environment_vars = useAppSelector((state) => state.settings.environment_variables);

  return (
    <FormRow
      label="Variables"
      htmlFor="inputBuilderSettingsEnvironmentVars"
      helper="Semicolon-separated KEY=VALUE pairs passed to workflow execution."
    >
      <TextField
        id="inputBuilderSettingsEnvironmentVars"
        value={environment_vars}
        onChange={(e) => dispatch(settingsSetEnvironmentVars(e.target.value))}
        fullWidth
      />
    </FormRow>
  );
};

export default EnvironmentOptions;
