import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormHelperText from '@mui/material/FormHelperText';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';

import {
  builderSetWorkflowParameters,
  builderUpdateWorkflowParameterReferences,
} from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';
import { IWorkflowParameter } from 'redux/types';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Row {
  id: string;
  original?: string;
  name: string;
  type: IWorkflowParameter['type'];
  default: unknown;
  description: string;
  options: string;
}

const parameterTypes: IWorkflowParameter['type'][] = [
  'string',
  'number',
  'boolean',
  'file',
  'folder',
  'select',
];

const namePattern = /^[A-Za-z_][A-Za-z0-9_]*$/;

const defaultFor = (type: IWorkflowParameter['type']): unknown => {
  if (type === 'number') return 0;
  if (type === 'boolean') return false;
  return '';
};

let nextRowId = 0;

const WorkflowParametersDialog = ({ open, onClose }: Props) => {
  const dispatch = useAppDispatch();
  const stored = useAppSelector((state) => state.builder.workflow_parameters);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    if (!open) return;
    setRows(
      Object.entries(stored).map(([name, parameter]) => ({
        id: `stored-${name}`,
        original: name,
        name,
        type: parameter.type,
        default: parameter.default ?? defaultFor(parameter.type),
        description: parameter.description ?? '',
        options: (parameter.options ?? []).join(', '),
      })),
    );
  }, [open, stored]);

  const duplicateNames = new Set(
    rows.map((row) => row.name).filter((name, index, all) => all.indexOf(name) !== index),
  );
  const hasErrors = rows.some((row) => !namePattern.test(row.name) || duplicateNames.has(row.name));

  const update = (id: string, patch: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const addParameter = () => {
    let index = rows.length + 1;
    let name = `parameter${index}`;
    while (rows.some((row) => row.name === name)) {
      index += 1;
      name = `parameter${index}`;
    }
    setRows((current) => [
      ...current,
      {
        id: `new-${nextRowId++}`,
        name,
        type: 'string',
        default: '',
        description: '',
        options: '',
      },
    ]);
  };

  const save = () => {
    if (hasErrors) return;
    const parameters: Record<string, IWorkflowParameter> = {};
    const renames: Record<string, string> = {};
    for (const row of rows) {
      const options =
        row.type === 'select'
          ? row.options
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean)
          : undefined;
      parameters[row.name] = {
        type: row.type,
        default: row.default,
        description: row.description || undefined,
        options,
      };
      if (row.original && row.original !== row.name) renames[row.original] = row.name;
    }
    const currentNames = new Set(rows.map((row) => row.name));
    const removed = Object.keys(stored).filter((name) => !currentNames.has(name));
    dispatch(builderUpdateWorkflowParameterReferences({ renames, removed }));
    dispatch(builderSetWorkflowParameters(parameters));
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Workflow parameters</DialogTitle>
      <DialogContent>
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
            mb: 2,
          }}
        >
          Define reusable values here, then bind module parameters to them from the module
          configuration pane. Bindings resolve when the workflow is built.
        </Typography>
        <Stack spacing={1.5}>
          {rows.length === 0 && (
            <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
              <Typography
                variant="body2"
                sx={{
                  color: 'text.secondary',
                }}
              >
                No workflow parameters yet.
              </Typography>
            </Paper>
          )}
          {rows.map((row) => {
            const nameError = !namePattern.test(row.name)
              ? 'Use letters, numbers and underscores, starting with a letter or underscore.'
              : duplicateNames.has(row.name)
                ? 'Parameter names must be unique.'
                : '';
            return (
              <Paper key={row.id} variant="outlined" sx={{ p: 2 }}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1.2fr 0.8fr 40px' },
                    gap: 1.5,
                    alignItems: 'start',
                  }}
                >
                  <Box>
                    <TextField
                      id={`workflow-param-name-${row.id}`}
                      label="Name"
                      value={row.name}
                      onChange={(event) => update(row.id, { name: event.target.value })}
                      error={Boolean(nameError)}
                      fullWidth
                    />
                    {nameError && <FormHelperText error>{nameError}</FormHelperText>}
                  </Box>
                  <Select
                    value={row.type}
                    onChange={(event) => {
                      const type = event.target.value as IWorkflowParameter['type'];
                      update(row.id, {
                        type,
                        default: defaultFor(type),
                        options: type === 'select' ? row.options : '',
                      });
                    }}
                    fullWidth
                  >
                    {parameterTypes.map((type) => (
                      <MenuItem key={type} value={type}>
                        {type}
                      </MenuItem>
                    ))}
                  </Select>
                  <IconButton
                    aria-label={`Remove ${row.name}`}
                    onClick={() =>
                      setRows((current) => current.filter((item) => item.id !== row.id))
                    }
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
                <Divider sx={{ my: 1.5 }} />
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1.5fr' },
                    gap: 1.5,
                  }}
                >
                  <TextField
                    id={`workflow-param-default-${row.id}`}
                    label="Default"
                    value={String(row.default ?? '')}
                    onChange={(event) => {
                      const value = event.target.value;
                      const next =
                        row.type === 'number'
                          ? value === ''
                            ? 0
                            : Number(value)
                          : row.type === 'boolean'
                            ? value === 'true'
                            : value;
                      update(row.id, { default: next });
                    }}
                    fullWidth
                  />
                  <TextField
                    id={`workflow-param-description-${row.id}`}
                    label="Description"
                    value={row.description}
                    onChange={(event) => update(row.id, { description: event.target.value })}
                    fullWidth
                  />
                  {row.type === 'select' && (
                    <TextField
                      id={`workflow-param-options-${row.id}`}
                      label="Options"
                      helperText="Comma-separated values"
                      value={row.options}
                      onChange={(event) => update(row.id, { options: event.target.value })}
                      fullWidth
                    />
                  )}
                </Box>
              </Paper>
            );
          })}
        </Stack>
        <Button
          id="btnWorkflowParameterAdd"
          startIcon={<AddIcon />}
          onClick={addParameter}
          sx={{ mt: 2 }}
        >
          Add parameter
        </Button>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          id="btnWorkflowParameterSave"
          variant="contained"
          onClick={save}
          disabled={hasErrors}
        >
          Save parameters
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default WorkflowParametersDialog;
