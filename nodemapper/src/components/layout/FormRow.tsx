import Box from '@mui/material/Box';
import FormHelperText from '@mui/material/FormHelperText';
import Typography from '@mui/material/Typography';
import React from 'react';

interface FormRowProps {
  label: string;
  children: React.ReactNode;
  helper?: React.ReactNode;
  error?: boolean;
  htmlFor?: string;
  labelWidth?: number | string;
}

const FormRow = ({ label, children, helper, error, htmlFor, labelWidth = 180 }: FormRowProps) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: `${labelWidth}px minmax(0, 1fr)` },
      gap: { xs: 0.5, sm: 2 },
      alignItems: 'start',
      mb: 1.5,
    }}
  >
    <Typography
      component="label"
      htmlFor={htmlFor}
      variant="body2"
      sx={{ pt: { sm: 1 }, fontWeight: 500, color: 'text.secondary' }}
    >
      {label}
    </Typography>
    <Box sx={{ minWidth: 0 }}>
      {children}
      {helper && <FormHelperText error={error}>{helper}</FormHelperText>}
    </Box>
  </Box>
);

export default FormRow;
