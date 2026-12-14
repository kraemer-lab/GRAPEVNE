import { DialogPrompt } from 'components/DialogPrompt';
import { DropdownMenu, NestedMenuItem, useMenu } from 'components/DropdownMenu';
import Toolbar from 'components/layout/Toolbar';
import React, { forwardRef } from 'react';
import { MenuBuildModule } from './components/MenuBuildModule';
import WorkflowParametersDialog from './components/WorkflowParametersDialog';
import { HeaderDialogPromptProps } from './header-types';

import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

import {
  builderBuildAndRun,
  builderBuildAsModule,
  builderBuildAsWorkflow,
  builderBuildSelectionAsModule,
  builderCleanBuildFolder,
  builderExportAsPNG,
  builderExportAsSVG,
  builderForkModule,
  builderLoadScene,
  builderNodeDeselected,
  builderOpenResultsFolder,
  builderPackageWorkflow,
  builderSaveModuleScene,
  builderSaveScene,
  builderSetEdges,
  builderSetNodes,
} from 'redux/actions';

import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import ForkRightIcon from '@mui/icons-material/ForkRight';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import TuneIcon from '@mui/icons-material/Tune';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';

const displayAPI = window.displayAPI;

const MenuGraphDropdown = () => {
  const dispatch = useAppDispatch();
  const { closeAllMenus } = useMenu();

  // Load scene from file
  const btnLoadScene = () => {
    closeAllMenus();
    dispatch(builderLoadScene());
  };

  // Save scene to file
  const btnSaveScene = () => {
    closeAllMenus();
    dispatch(builderSaveScene());
  };

  const btnBuilderExportAsPNG = () => {
    closeAllMenus();
    dispatch(builderExportAsPNG());
  };

  const btnBuilderExportAsSVG = () => {
    closeAllMenus();
    dispatch(builderExportAsSVG());
  };

  // Clear scene / canvas
  const btnClearScene = () => {
    closeAllMenus();
    dispatch(builderNodeDeselected());
    dispatch(builderSetNodes([]));
    dispatch(builderSetEdges([]));
  };

  return (
    <>
      <MenuItem id="btnBuilderLoadScene" onClick={btnLoadScene}>
        Load scene
      </MenuItem>
      <MenuItem id="btnBuilderSaveScene" onClick={btnSaveScene}>
        Save scene
      </MenuItem>
      <NestedMenuItem label="EXPORT">
        <MenuItem id="btnBuilderExportAsPNG" onClick={btnBuilderExportAsPNG}>
          PNG image
        </MenuItem>
        <MenuItem id="btnBuilderExportAsSVG" onClick={btnBuilderExportAsSVG}>
          SVG image
        </MenuItem>
      </NestedMenuItem>
      <MenuItem id="btnBuilderClearScene" onClick={btnClearScene}>
        Clear scene
      </MenuItem>
    </>
  );
};

interface MenuBuildAndRunDropdownProps {
  promptDialog: HeaderDialogPromptProps;
}

const MenuBuildAndRunDropdown = forwardRef(
  ({ promptDialog }: MenuBuildAndRunDropdownProps, ref) => {
    const dispatch = useAppDispatch();
    const selected_nodes = useAppSelector((state) => state.builder.selected_nodes);
    const zero_selected_nodes = selected_nodes.length === 0;
    const { closeAllMenus } = useMenu();

    // Run - build and run the workflow
    const btnTestBuild = () => {
      closeAllMenus();
      dispatch(builderBuildAndRun());
    };

    // Clean build folder
    const btnCleanBuildFolder = () => {
      closeAllMenus();
      dispatch(builderCleanBuildFolder());
    };

    // Build as workflow
    const btnBuildAsWorkflow = () => {
      closeAllMenus();
      dispatch(builderBuildAsWorkflow());
    };

    // Publish workflow (online modules only)
    const btnPackageWorkflow = () => {
      closeAllMenus();
      dispatch(builderPackageWorkflow());
    };

    return (
      <>
        <MenuItem id="btnBuilderBuildAndTest" onClick={btnTestBuild}>
          Test build
        </MenuItem>
        <MenuItem id="btnCleanBuildFolder" onClick={btnCleanBuildFolder}>
          Delete test build
        </MenuItem>
        <Divider />
        <MenuBuildModule
          label="MODULE FROM SELECTION"
          disabled={zero_selected_nodes}
          build_fcn={builderBuildSelectionAsModule}
          promptDialog={promptDialog}
          ref={ref}
        />
        <MenuBuildModule
          label="MODULE FROM WORKFLOW"
          build_fcn={builderBuildAsModule}
          promptDialog={promptDialog}
          ref={ref}
        />
        <Divider />
        <MenuItem id="btnBuilderBuildAsWorkflow" onClick={btnBuildAsWorkflow}>
          Build workflow
        </MenuItem>
        <MenuItem id="btnBuilderPackageWorkflow" onClick={btnPackageWorkflow}>
          Publish workflow
        </MenuItem>
      </>
    );
  },
);

const Header = () => {
  const [promptDialogTitle, setPromptDialogTitle] = React.useState('');
  const [promptDialogOpen, setPromptDialogOpen] = React.useState(false);
  const [promptDialogValue, setPromptDialogValue] = React.useState('');
  const [promptDialogContent, setPromptDialogContent] = React.useState('');
  const [promptDialogConfirm, setPromptDialogConfirm] = React.useState(() => () => {});
  const [workflowParametersOpen, setWorkflowParametersOpen] = React.useState(false);
  const inputRef = React.useRef(null);

  const promptDialog: HeaderDialogPromptProps = {
    open: promptDialogOpen,
    title: promptDialogTitle,
    setTitle: setPromptDialogTitle,
    content: promptDialogContent,
    setOpen: setPromptDialogOpen,
    setContent: setPromptDialogContent,
    value: promptDialogValue,
    setValue: setPromptDialogValue,
    inputRef: inputRef,
    onConfirm: promptDialogConfirm,
    setOnConfirm: setPromptDialogConfirm,
  };

  const dispatch = useAppDispatch();
  const build_in_progress = useAppSelector((state) => state.builder.build_in_progress);
  const activeTab = useAppSelector((state) =>
    state.builder.tabs.find((item) => item.id === state.builder.activeTabId),
  );
  const readOnly = activeTab?.readonly ?? false;
  const isModuleTab = activeTab !== undefined && activeTab.id !== 'root';
  const canFork = readOnly && activeTab?.source?.type === 'github';

  const forkModule = async () => {
    const folders = await displayAPI.SelectFolder('');
    if (folders.length > 0) dispatch(builderForkModule(folders[0]));
  };

  // Has a test build been run yet?
  const hasTestRun = useAppSelector((state) => state.builder.workdir !== '');

  // Open results folder
  const btnOpenResultsFolder = () => {
    dispatch(builderOpenResultsFolder());
  };

  return (
    <>
      {/* Prompt dialog - keep outside of the menu, otherwise focus issues */}
      <DialogPrompt
        open={promptDialogOpen}
        value={promptDialogValue}
        inputRef={inputRef}
        title={promptDialogTitle}
        content={promptDialogContent}
        onChange={(event) => {
          setPromptDialogValue(event.target.value);
        }}
        onCancel={() => {
          setPromptDialogOpen(false);
        }}
        onConfirm={() => {
          setPromptDialogOpen(false);
          promptDialogConfirm();
        }}
      />

      <WorkflowParametersDialog
        open={workflowParametersOpen}
        onClose={() => setWorkflowParametersOpen(false)}
      />

      {/* Header menu bar */}
      <Toolbar
        left={
          <>
            <DropdownMenu
              id="btnGraphDropdown"
              label="Scene"
              disabled={readOnly || isModuleTab}
              variant="outlined"
            >
              <MenuGraphDropdown />
            </DropdownMenu>
            <Button
              id="btnWorkflowParameters"
              onClick={() => setWorkflowParametersOpen(true)}
              variant="outlined"
              startIcon={<TuneIcon />}
              disabled={readOnly}
            >
              Parameters
            </Button>
          </>
        }
        center={
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              minWidth: 150,
            }}
          >
            <DropdownMenu
              id="btnBuildAndRunDropdown"
              label="Build & Run"
              disabled={build_in_progress || readOnly || isModuleTab}
              startIcon={<PlayArrowIcon />}
            >
              <MenuBuildAndRunDropdown promptDialog={promptDialog} ref={inputRef} />
            </DropdownMenu>
            <Box sx={{ width: '100%', height: 4, mt: 0.5 }}>
              {build_in_progress && <LinearProgress sx={{ height: 4, borderRadius: 2 }} />}
            </Box>
          </Box>
        }
        right={
          <>
            {isModuleTab && !readOnly && (
              <Button
                id="btnSaveModuleScene"
                onClick={() => dispatch(builderSaveModuleScene())}
                variant="contained"
                startIcon={<SaveIcon />}
              >
                Save module
              </Button>
            )}
            {isModuleTab && canFork && (
              <Button
                id="btnForkModule"
                onClick={forkModule}
                variant="outlined"
                startIcon={<ForkRightIcon />}
              >
                Fork module
              </Button>
            )}
            <Button
              id="btnBuilderOpenResultsFolder"
              className="btn"
              onClick={btnOpenResultsFolder}
              variant="outlined"
              startIcon={<FolderOpenIcon />}
              disabled={!hasTestRun || readOnly || isModuleTab}
            >
              Open results
            </Button>
          </>
        }
      />
    </>
  );
};

export default Header;
