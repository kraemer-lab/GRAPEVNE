import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import React, { useEffect, useState } from 'react';

import PageHeader from 'components/layout/PageHeader';
import SectionCard from 'components/layout/SectionCard';
import { settingsWriteStoreConfig } from 'redux/actions';
import { useAppDispatch } from 'redux/store/hooks';

import DarkModeOption from './DarkModeOption';
import EnvironmentOptions from './EnvironmentOptions';
import InterfaceOptions from './InterfaceOptions';
import RepoOptions from './RepoOptions';
import RuntimeOptions from './RuntimeOptions';
import SnakemakeOptions from './SnakemakeOptions';

type SettingsSection = 'general' | 'sources' | 'execution';

const Settings = () => {
  const dispatch = useAppDispatch();
  const [section, setSection] = useState<SettingsSection>('general');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    return () => {
      dispatch(settingsWriteStoreConfig());
    };
  }, [dispatch]);

  const save = () => {
    dispatch(settingsWriteStoreConfig());
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      <Box sx={{ px: { xs: 2, md: 3 }, pt: { xs: 2, md: 3 }, pb: 1 }}>
        <PageHeader
          title="Settings"
          description="Configure the workspace, module sources and workflow execution."
          actions={
            <Button id="btnSettingsSave" variant="contained" onClick={save}>
              {saved ? 'Saved' : 'Save settings'}
            </Button>
          }
        />
      </Box>
      <Box sx={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <Tabs
          orientation="vertical"
          value={section}
          onChange={(_event, value) => setSection(value)}
          sx={{ borderRight: 1, borderColor: 'divider', minWidth: { xs: 128, sm: 170 }, pt: 1 }}
        >
          <Tab id="settings-tab-general" label="General" value="general" />
          <Tab id="settings-tab-sources" label="Sources" value="sources" />
          <Tab id="settings-tab-execution" label="Execution" value="execution" />
        </Tabs>
        <Box sx={{ flex: 1, overflowY: 'auto', px: { xs: 2, md: 3 }, py: 2 }}>
          <Box sx={{ maxWidth: 920, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {section === 'general' && (
              <>
                <SectionCard title="Appearance" actions={<DarkModeOption />}>
                  <InterfaceOptions />
                </SectionCard>
              </>
            )}
            {section === 'sources' && (
              <SectionCard
                title="Repositories"
                description="Enable, add, clone or remove local and GitHub module sources."
              >
                <RepoOptions />
              </SectionCard>
            )}
            {section === 'execution' && (
              <>
                <SectionCard>
                  <RuntimeOptions />
                </SectionCard>
                <SectionCard
                  title="Snakemake execution"
                  description="Choose the execution backend and pass additional Snakemake CLI flags."
                >
                  <SnakemakeOptions />
                </SectionCard>
                <SectionCard
                  title="Environment variables"
                  description="Variables injected into workflow execution."
                >
                  <EnvironmentOptions />
                </SectionCard>
              </>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default Settings;
