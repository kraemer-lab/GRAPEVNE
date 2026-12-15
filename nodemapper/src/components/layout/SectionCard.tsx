import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import React from 'react';

interface SectionCardProps {
  title?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  sx?: object;
}

const SectionCard = ({ title, description, actions, children, sx }: SectionCardProps) => (
  <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, ...sx }}>
    {(title || description || actions) && (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          mb: 2,
        }}
      >
        <Box>
          {title && (
            <Typography variant="h6" component="h2">
              {title}
            </Typography>
          )}
          {description && (
            <Typography
              variant="body2"
              sx={{
                color: 'text.secondary',
                mt: 0.5,
              }}
            >
              {description}
            </Typography>
          )}
        </Box>
        {actions && <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>{actions}</Box>}
      </Box>
    )}
    {children}
  </Paper>
);

export default SectionCard;
