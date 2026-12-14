import Box from '@mui/material/Box';
import React from 'react';

interface ToolbarProps {
  left?: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
}

const Toolbar = ({ left, center, right }: ToolbarProps) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 1,
      flexWrap: 'wrap',
      minHeight: 40,
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>{left}</Box>
    {center && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{center}</Box>}
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>{right}</Box>
  </Box>
);

export default Toolbar;
