import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import React from 'react';

import FormRow from 'components/layout/FormRow';

interface IItem {
  label: string;
  value: string;
}

interface IInputItem {
  id: string;
  label: string;
  value: string;
  list: IItem[];
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  helper?: React.ReactNode;
}

const SelectItem = ({ id, label, value, list, onChange, helper }: IInputItem) => (
  <FormRow label={label} htmlFor={id} helper={helper}>
    <Select id={id} value={value} onChange={onChange} fullWidth>
      {list.map((item) => (
        <MenuItem key={item.value} value={item.value}>
          {item.label}
        </MenuItem>
      ))}
    </Select>
  </FormRow>
);

export default SelectItem;
