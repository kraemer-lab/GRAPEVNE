import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  sx?: object;
}

const PageHeader = ({ title, description, actions, sx }: PageHeaderProps) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 2,
      flexWrap: 'wrap',
      ...sx,
    }}
  >
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="h5" component="h1">
        {title}
      </Typography>
      {description && (
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
            mt: 0.5,
            maxWidth: 760,
          }}
        >
          {description}
        </Typography>
      )}
    </Box>
    {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
  </Box>
);

export default PageHeader;
