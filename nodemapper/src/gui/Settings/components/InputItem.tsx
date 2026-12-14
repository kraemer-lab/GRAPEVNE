import TextField from '@mui/material/TextField';
import React from 'react';

import FormRow from 'components/layout/FormRow';

interface IInputItem {
  id: string;
  type?: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  helper?: React.ReactNode;
}

const InputItem = ({ id, type = 'text', label, value, onChange, helper }: IInputItem) => (
  <FormRow label={label} htmlFor={id} helper={helper}>
    <TextField id={id} type={type} value={value} onChange={onChange} fullWidth />
  </FormRow>
);

export default InputItem;
