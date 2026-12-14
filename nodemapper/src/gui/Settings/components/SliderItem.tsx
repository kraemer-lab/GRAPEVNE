import Slider from '@mui/material/Slider';
import React from 'react';

import FormRow from 'components/layout/FormRow';

interface ISliderItem {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  valueLabelDisplay: 'auto' | 'on' | 'off';
  onChange: (e: Event, value: number | number[]) => void;
}

const SliderItem = ({
  id,
  label,
  value,
  min,
  max,
  step,
  valueLabelDisplay,
  onChange,
}: ISliderItem) => (
  <FormRow label={label} htmlFor={id}>
    <Slider
      id={id}
      value={value}
      min={min}
      max={max}
      step={step}
      valueLabelDisplay={valueLabelDisplay}
      onChange={onChange}
      sx={{ mt: 1 }}
    />
  </FormRow>
);

export default SliderItem;
