import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import React, { useState } from 'react';
import { useAppSelector } from 'redux/store/hooks';

const duration = (ms: number): string => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
};

const StatusBar: React.FC = () => {
  const [status, setStatus] = useState('');
  const [now, setNow] = useState(Date.now());
  const statustext = useAppSelector((state) => state.builder.statustext);
  const run = useAppSelector((state) => state.builder.run);
  React.useEffect(() => {
    setStatus(statustext);
  }, [statustext]);
  React.useEffect(() => {
    if (run.status !== 'running') {
      setNow(Date.now());
      return;
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [run.status]);

  const elapsed = run.startedAt ? duration((run.finishedAt ?? now) - run.startedAt) : '';
  const progress = run.total ? `${run.completed}/${run.total} steps` : `${run.completed} steps`;

  let runText = '';
  if (run.status === 'running') {
    runText = [run.currentJob ? `Running ${run.currentJob}` : 'Running', progress, elapsed]
      .filter(Boolean)
      .join(' · ');
  } else if (run.status === 'succeeded') {
    runText = `Run complete · ${progress} · ${elapsed}`;
  } else if (run.status === 'failed') {
    runText = `Run failed${run.error ? `: ${run.error}` : ''} · ${progress} · ${elapsed}`;
  }

  return (
    <Box
      className="status-bar"
      sx={{
        ml: '10px',
        display: 'flex',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Typography variant="body2">{status ? status : <br />}</Typography>
      {runText && (
        <Typography variant="body2" color={run.status === 'failed' ? 'error' : 'text.secondary'}>
          {runText}
        </Typography>
      )}
    </Box>
  );
};

export default StatusBar;
