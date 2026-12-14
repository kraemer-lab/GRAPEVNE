import { TreeItem } from '@mui/x-tree-view/TreeItem';
import React, { useEffect } from 'react';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';

import AddIcon from '@mui/icons-material/AddBox';
import RemoveIcon from '@mui/icons-material/IndeterminateCheckBox';
import IconButton from '@mui/material/IconButton';
import Input from '@mui/material/Input';
import InputAdornment from '@mui/material/InputAdornment';
import Typography from '@mui/material/Typography';

import FolderOpenIcon from '@mui/icons-material/FolderOpen';

import { parameterColors } from '../../../theme';

const displayAPI = window.displayAPI;

const colorFor = (t: 'string' | 'number' | 'boolean') =>
  parameterColors[t] ?? parameterColors.string;

interface IEditBoxText {
  id?: string;
  value: string;
  valueType?: string;
  onSave?: (v: string) => void;
  allowEdit?: boolean;
}

const EditBoxTextDefaults: IEditBoxText = {
  id: '',
  value: '',
  valueType: 'string',
  allowEdit: true,
  onSave: () => {},
};

export const EditBoxText = (userprops: IEditBoxText) => {
  const {
    id,
    value,
    valueType,
    allowEdit,
    onSave,
  }: IEditBoxText = { ...EditBoxTextDefaults, ...userprops };
  const [name, setName] = React.useState(value);
  const [hasChanged, setHasChanged] = React.useState(false);

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
    setHasChanged(true);
  };

  const onBlur = () => {
    if (hasChanged) {
      setHasChanged(false);
      onSave(name);
    }
  };

  useEffect(() => {
    return () => {
      onBlur(); // on unmount
    };
  }, []);

  return (
    <Input
      id={id}
      value={name}
      onChange={onChange}
      onKeyPress={(event) => {
        if (event.key === 'Enter') {
          onBlur();
        }
      }}
      onKeyDown={(e) => e.stopPropagation()} // prevent letter search-select in TreeView
      onBlur={onBlur}
      slotProps={{
        input: { sx: { color: colorFor(valueType as 'string' | 'number' | 'boolean') } },
      }}
      disabled={!allowEdit}
      size="small"
      margin="none"
      fullWidth
    />
  );
};

interface IEditBoxSelect {
  value: string;
  options: { label: string; value: string }[];
  onSave;
  disabled?: boolean;
}

export const EditBoxSelect = ({ value, options, onSave, disabled }: IEditBoxSelect) => {
  const [name, setName] = React.useState(value);

  return (
    <Select
      value={name}
      disabled={disabled}
      size="small"
      variant="standard"
      onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
        setName(event.target.value);
      }}
      slotProps={{
        input: {
          sx: { color: colorFor('boolean') },
          onBlur: () => onSave(name),
        },
      }}
      fullWidth
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </Select>
  );
};

interface IEditBoxBoolean {
  value: string;
  onSave;
  disabled?: boolean;
}

export const EditBoxBoolean = ({ value, onSave, disabled }: IEditBoxBoolean) => {
  const [name, setName] = React.useState(value);

  return (
    <Select
      value={name}
      disabled={disabled}
      size="small"
      variant="standard"
      onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
        setName(event.target.value);
      }}
      slotProps={{
        input: {
          sx: { color: colorFor('boolean') },
          onBlur: () => onSave(name),
        },
      }}
      fullWidth
    >
      <MenuItem key="true" value="true">
        true
      </MenuItem>
      <MenuItem key="false" value="false">
        false
      </MenuItem>
    </Select>
  );
};

interface IEditBoxList {
  label: string;
  keyitem: string;
  keylist: string[];
  json;
  onSave: (v) => void;
  nodecount: string;
  readOnly?: boolean;
}

export const EditBoxList = ({
  label,
  keyitem,
  keylist,
  json,
  onSave,
  nodecount,
  readOnly = false,
}: IEditBoxList) => {
  // Isolate current branch in the json tree (indexed by keylist)
  let jsonObj = json;
  for (let i = 0; i < keylist.length; i++) {
    jsonObj = jsonObj[keylist[i]];
  }
  jsonObj = jsonObj[keyitem];

  console.log('jsonObj:', jsonObj);

  const listitems = Object.keys(jsonObj).map((key) => {
    return (
      <Box key={key} sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
        <IconButton
          size="small"
          disabled={readOnly}
          onClick={() => {
            jsonObj = jsonObj.filter((_, i) => i !== parseInt(key));
            onSave(jsonObj);
          }}
        >
          <RemoveIcon />
        </IconButton>
        <EditBoxText
          key={key}
          id={key}
          value={jsonObj[key]}
          allowEdit={!readOnly}
          onSave={(v) => {
            jsonObj[key] = v;
            onSave(jsonObj);
          }}
        />
      </Box>
    );
  });

  return (
    <TreeItem sx={{ width: '100%' }} itemId={nodecount} key={keyitem} label={label}>
      <Stack>{listitems}</Stack>

      <IconButton
        size="small"
        disabled={readOnly}
        onClick={() => {
          jsonObj.push('');
          onSave(jsonObj);
        }}
      >
        <AddIcon />
      </IconButton>
    </TreeItem>
  );
};

interface IEditBoxFile {
  id?: string;
  value: string | Record<string, string>;
  valueType?: string;
  onSave?: (v) => void;
  allowEdit?: boolean;
}

const EditBoxFileDefaults: IEditBoxFile = {
  id: '',
  value: '',
  valueType: 'string',
  allowEdit: true,
  onSave: () => {},
};

export const EditBoxFile = (userprops: IEditBoxFile) => {
  const {
    id,
    value,
    valueType,
    allowEdit,
    onSave,
  }: IEditBoxFile = { ...EditBoxFileDefaults, ...userprops };
  const displayValue =
    typeof value === 'string'
      ? value
      : [value?.['Folder'], value?.['Filename']].filter(Boolean).join('/');
  const [name, setName] = React.useState(displayValue);
  const [hasChanged, setHasChanged] = React.useState(false);

  const onChangeByEdit = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
    setHasChanged(true);
  };

  const onChangeByPicker = (v: string) => {
    setName(v);
    saveFileStruct(v);
  };

  const saveFileStruct = (v: string) => {
    if (v === undefined) return;
    onSave(v);
  };

  const onBlur = () => {
    if (hasChanged) {
      setHasChanged(false);
      saveFileStruct(name);
    }
  };

  useEffect(() => {
    return () => {
      onBlur(); // on unmount
    };
  }, []);

  return (
    <Input
      id={id}
      value={name}
      onChange={onChangeByEdit}
      onKeyPress={(event) => {
        if (event.key === 'Enter') {
          onBlur();
        }
      }}
      onKeyDown={(e) => e.stopPropagation()} // prevent letter search-select in TreeView
      onBlur={onBlur}
      slotProps={{
        input: { sx: { color: colorFor(valueType as 'string' | 'number' | 'boolean') } },
      }}
      endAdornment={
        <InputAdornment position="end">
          <FileOpen filename={name} onChange={onChangeByPicker} />
        </InputAdornment>
      }
      disabled={!allowEdit}
      size="small"
      margin="none"
      fullWidth
    />
  );
};

interface IEditBoxFolder {
  id?: string;
  value: string;
  valueType?: string;
  onSave?: (v) => void;
  allowEdit?: boolean;
}

const EditBoxFolderDefaults: IEditBoxFolder = {
  id: '',
  value: '',
  valueType: 'string',
  allowEdit: true,
  onSave: () => {},
};

export const EditBoxFolder = (userprops: IEditBoxFolder) => {
  const {
    id,
    value,
    valueType,
    allowEdit,
    onSave,
  }: IEditBoxFolder = { ...EditBoxFolderDefaults, ...userprops };
  const [name, setName] = React.useState(value);
  const [hasChanged, setHasChanged] = React.useState(false);

  const onChangeByEdit = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
    setHasChanged(true);
  };

  const onChangeByPicker = (v: string) => {
    setName(v);
    saveFileStruct(v);
  };

  const saveFileStruct = (v: string) => {
    let folder = '';
    if (v === undefined) return;
    if (typeof v === 'string') {
      folder = v;
    }
    onSave(folder);
  };

  const onBlur = () => {
    if (hasChanged) {
      setHasChanged(false);
      saveFileStruct(name);
    }
  };

  useEffect(() => {
    return () => {
      onBlur(); // on unmount
    };
  }, []);

  return (
    <Input
      id={id}
      value={name}
      onChange={onChangeByEdit}
      onKeyPress={(event) => {
        if (event.key === 'Enter') {
          onBlur();
        }
      }}
      onKeyDown={(e) => e.stopPropagation()} // prevent letter search-select in TreeView
      onBlur={onBlur}
      slotProps={{
        input: { sx: { color: colorFor(valueType as 'string' | 'number' | 'boolean') } },
      }}
      endAdornment={
        <InputAdornment position="end">
          <FolderOpen foldername={name} onChange={onChangeByPicker} />
        </InputAdornment>
      }
      disabled={!allowEdit}
      size="small"
      margin="none"
      fullWidth
    />
  );
};

const FileOpen = (props: { filename; onChange }) => {
  return (
    <span
      style={{
        cursor: 'pointer',
        fontSize: '0.8em',
      }}
      onClick={() => {
        displayAPI.SelectFile(props.filename).then((file) => {
          props.onChange(file[0]);
        });
      }}
    >
      <Typography variant="key" sx={{ marginLeft: '5px' }}>
        <FolderOpenIcon />
      </Typography>
    </span>
  );
};

const FolderOpen = (props: { foldername; onChange }) => {
  return (
    <span
      style={{
        cursor: 'pointer',
        fontSize: '0.8em',
      }}
      onClick={() => {
        displayAPI.SelectFolder(props.foldername).then((file) => {
          props.onChange(file[0]);
        });
      }}
    >
      <Typography variant="key" sx={{ marginLeft: '5px' }}>
        <FolderOpenIcon />
      </Typography>
    </span>
  );
};
