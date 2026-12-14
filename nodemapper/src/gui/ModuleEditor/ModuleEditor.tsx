import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import React from 'react';

import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import PageHeader from 'components/layout/PageHeader';
import SectionCard from 'components/layout/SectionCard';
import { newmoduleLoad } from 'redux/actions';
import { useAppDispatch } from 'redux/store/hooks';

import ModuleCommands from './components/Commands';
import ModuleDocString from './components/DocString';
import ModuleEnvironment from './components/Environment';
import ModuleInputs from './components/Inputs';
import ModuleBuild from './components/ModuleBuild';
import ModuleNameAndRepo from './components/NameAndRepo';
import ModuleOutputs from './components/OutputFiles';
import ModuleParameters from './components/Parameters';
import ModulePayloadResources from './components/PayloadResources';
import ModulePayloadScripts from './components/PayloadScripts';

const displayAPI = window.displayAPI;

const ModuleEditor = () => {
  const dispatch = useAppDispatch();

  const openExisting = async () => {
    const folders = await displayAPI.SelectFolder('');
    if (folders.length > 0) dispatch(newmoduleLoad(folders[0]));
  };

  return (
    <Box sx={{ height: '100%', overflowY: 'auto' }}>
      <Box
        sx={{
          maxWidth: 1100,
          mx: 'auto',
          px: { xs: 2, md: 3 },
          py: { xs: 2, md: 3 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <PageHeader
          title="Module editor"
          description="Create a module from scratch or open an existing local v2 module for editing."
          actions={
            <Button
              id="btnNewModuleLoad"
              variant="outlined"
              startIcon={<FolderOpenIcon />}
              onClick={openExisting}
            >
              Open existing module
            </Button>
          }
        />
        <SectionCard
          title="Identity and destination"
          description="Name the module and choose where it will be written."
        >
          <ModuleNameAndRepo />
        </SectionCard>
        <SectionCard title="Description" description="Explain what the module does and how to use it.">
          <ModuleDocString />
        </SectionCard>
        <SectionCard
          title="Interface"
          description="Define input ports, input files and generated outputs."
        >
          <ModuleInputs />
          <Box sx={{ mt: 3 }}>
            <ModuleOutputs />
          </Box>
        </SectionCard>
        <SectionCard
          title="Parameters"
          description="Default parameter values exported with the module."
        >
          <ModuleParameters />
        </SectionCard>
        <SectionCard
          title="Environment"
          description="Optional conda environment and package search."
        >
          <ModuleEnvironment />
        </SectionCard>
        <SectionCard title="Payload" description="Scripts and resources copied into the module.">
          <ModulePayloadScripts />
          <Box sx={{ mt: 3 }}>
            <ModulePayloadResources />
          </Box>
        </SectionCard>
        <SectionCard title="Command" description="The command executed by the generated Snakemake rule.">
          <ModuleCommands />
        </SectionCard>
        <SectionCard title="Build" description="Validate the configuration and write the module.">
          <ModuleBuild />
        </SectionCard>
      </Box>
    </Box>
  );
};

export default ModuleEditor;
