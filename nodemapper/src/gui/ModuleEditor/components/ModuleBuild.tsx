import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import DialogWait from 'components/DialogWait';
import React from 'react';

import {
  newmoduleBuild,
  newmoduleClear,
  newmoduleOpenModuleFolder,
  newmoduleUpdateBuild,
} from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

const ModuleBuild = () => {
  const moduleState = useAppSelector((state) => state.newmodule);
  const building = useAppSelector((state) => state.newmodule.result.building);
  const overwrite = useAppSelector(
    (state) => state.newmodule.build.overwrite_existing_module_folder,
  );
  const dispatch = useAppDispatch();

  const handleBuildClick = () => {
    dispatch(newmoduleBuild());
  };

  const handleClearClick = () => {
    dispatch(newmoduleClear());
  };

  const handleOpenModuleFolder = () => {
    dispatch(newmoduleOpenModuleFolder());
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Typography variant="body2" gutterBottom>
        Create the module by building it from the provided configuration.
      </Typography>
      <Divider />
      <Box sx={{ mt: 2 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button id="btnNewModuleBuild" variant="contained" onClick={handleBuildClick}>
            Build module
          </Button>
          <Button
            id="btnNewModuleOpenModuleFolder"
            variant="outlined"
            onClick={handleOpenModuleFolder}
            disabled={!moduleState.result.folder}
          >
            Open module folder
          </Button>
          <Button id="btnNewModuleClear" variant="text" onClick={handleClearClick}>
            Clear
          </Button>
        </Box>
        <FormControlLabel
          control={
            <Checkbox
              id="newmodule-overwrite"
              checked={overwrite}
              onChange={(event) =>
                dispatch(
                  newmoduleUpdateBuild({
                    overwrite_existing_module_folder: event.target.checked,
                  }),
                )
              }
            />
          }
          label="Overwrite existing module folder"
        />
        <DialogWait open={building} text={'Building module...'} />
      </Box>
    </Box>
  );
};

export default ModuleBuild;
