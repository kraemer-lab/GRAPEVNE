import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React from 'react';

import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

const Parameters = () => {
  const moduleConfig = useAppSelector((state) => state.newmodule.config);
  const dispatch = useAppDispatch();

  const handleParamsChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({
      type: 'newmodule/update-config',
      payload: { ...moduleConfig, params: event.target.value },
    });
  };

  return (
    <>
      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
          mb: 1,
        }}
      >
        Default parameter values exported with the module. These are editable per workflow node.
      </Typography>
      <TextField
        id="module-params"
        placeholder={`param1: value1
"Parameter name 2": "Parameter value 2"`}
        multiline
        minRows={8}
        value={moduleConfig.params}
        onChange={handleParamsChange}
        helperText="YAML mapping"
        slotProps={{ input: { sx: { fontFamily: 'monospace', fontSize: 13 } } }}
        fullWidth
      />
    </>
  );
};

export default Parameters;
