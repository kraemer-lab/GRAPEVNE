import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import React from 'react';

import FormRow from 'components/layout/FormRow';
import { settingsSelectSnakemakeBackend, settingsSetSnakemakeArgs } from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

const SnakemakeOptions = () => {
  const dispatch = useAppDispatch();
  const snakemake_backend = useAppSelector((state) => state.settings.snakemake_backend);
  const snakemake_args = useAppSelector((state) => state.settings.snakemake_args);

  return (
    <>
      <FormRow label="Backend" htmlFor="settings-snakemake-backend">
        <Select
          id="settings-snakemake-backend"
          value={snakemake_backend}
          onChange={(e) => dispatch(settingsSelectSnakemakeBackend(e.target.value))}
          fullWidth
        >
          <MenuItem value="builtin">Built-in bundled runtime</MenuItem>
          <MenuItem value="system">System Snakemake</MenuItem>
        </Select>
      </FormRow>
      <FormRow
        label="Arguments"
        htmlFor="inputBuilderSettingsSnakemakeArgs"
        helper="Extra Snakemake CLI flags, for example --cores 4 --use-conda."
      >
        <TextField
          id="inputBuilderSettingsSnakemakeArgs"
          value={snakemake_args}
          onChange={(e) => dispatch(settingsSetSnakemakeArgs(e.target.value))}
          fullWidth
        />
      </FormRow>
    </>
  );
};

export default SnakemakeOptions;
