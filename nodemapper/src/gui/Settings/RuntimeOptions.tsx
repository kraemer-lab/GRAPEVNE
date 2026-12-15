import React, { useEffect, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

interface RuntimeStatus {
  ready: boolean;
  root: string;
  env: string;
  snakemake: string;
  version?: string;
}

const runtimeAPI = window.runtimeAPI;

const RuntimeOptions = () => {
  const [status, setStatus] = useState<RuntimeStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');

  const refresh = async () => {
    if (!runtimeAPI) return;
    const response = await runtimeAPI.Status();
    setStatus(response['body'] as RuntimeStatus);
  };

  useEffect(() => {
    refresh();
    if (!runtimeAPI) return;
    runtimeAPI.OnProgress((line) => setProgress(line));
    return () => runtimeAPI.OffProgress();
  }, []);

  const prepare = async () => {
    if (!runtimeAPI) return;
    setBusy(true);
    setError('');
    setProgress('Starting runtime preparation...');
    try {
      const response = await runtimeAPI.Ensure();
      if (response['returncode'] !== 0) {
        setError(
          String((response['body'] as Record<string, unknown>)['error'] ?? 'Runtime setup failed.'),
        );
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
      await refresh();
    }
  };

  const cancel = async () => {
    if (!runtimeAPI) return;
    await runtimeAPI.Cancel();
  };

  return (
    <Box>
      <Box
        sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}
      >
        <Box>
          <Typography variant="h6">Workflow runtime</Typography>
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              mt: 0.5,
            }}
          >
            Bundled micromamba and Snakemake v9. Prepared automatically on the first run, or here.
          </Typography>
        </Box>
        <Chip
          label={
            status?.ready ? `Ready${status.version ? ` (${status.version})` : ''}` : 'Not prepared'
          }
          color={status?.ready ? 'success' : 'default'}
          size="small"
          variant={status?.ready ? 'filled' : 'outlined'}
        />
      </Box>
      <Divider sx={{ my: 2 }} />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button id="btnRuntimePrepare" variant="outlined" onClick={prepare} disabled={busy}>
          {busy ? 'Preparing...' : status?.ready ? 'Verify runtime' : 'Prepare runtime'}
        </Button>
        {busy && (
          <Button id="btnRuntimeCancel" variant="text" color="inherit" onClick={cancel}>
            Cancel
          </Button>
        )}
      </Box>
      {status && (
        <Box sx={{ mt: 2, display: 'grid', gap: 0.5 }}>
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontFamily: 'monospace',
            }}
          >
            Runtime: {status.root}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontFamily: 'monospace',
            }}
          >
            Snakemake: {status.snakemake}
          </Typography>
        </Box>
      )}
      {progress && (
        <Typography
          variant="caption"
          sx={{
            color: 'text.secondary',
            display: 'block',
            mt: 1,
          }}
        >
          {progress}
        </Typography>
      )}
      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}
    </Box>
  );
};

export default RuntimeOptions;
