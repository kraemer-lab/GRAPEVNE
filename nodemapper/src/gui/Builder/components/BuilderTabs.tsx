import CloseIcon from '@mui/icons-material/Close';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import React from 'react';

import { builderActivateSceneTab, builderCloseSceneTab } from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

const BuilderTabs = () => {
  const dispatch = useAppDispatch();
  const tabs = useAppSelector((state) => state.builder.tabs);
  const activeTabId = useAppSelector((state) => state.builder.activeTabId);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        minHeight: 44,
        px: 1,
      }}
    >
      <Tabs
        value={activeTabId}
        onChange={(_event, value) => dispatch(builderActivateSceneTab(value))}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ minHeight: 44 }}
      >
        {tabs.map((tab) => (
          <Tab
            key={tab.id}
            value={tab.id}
            sx={{ minHeight: 44, textTransform: 'none', px: 2 }}
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {tab.readonly && <LockOutlinedIcon sx={{ fontSize: 14 }} />}
                <span>{tab.title}</span>
                {tab.id !== 'root' && (
                  <IconButton
                    component="span"
                    size="small"
                    aria-label={`Close ${tab.title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      dispatch(builderCloseSceneTab(tab.id));
                    }}
                    sx={{ p: 0.25 }}
                  >
                    <CloseIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                )}
              </Box>
            }
          />
        ))}
      </Tabs>
    </Box>
  );
};

export default BuilderTabs;
