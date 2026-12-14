import { DialogPrompt } from 'components/DialogPrompt';
import React from 'react';

export interface HeaderDialogPromptProps extends React.ComponentProps<typeof DialogPrompt> {
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setTitle: React.Dispatch<React.SetStateAction<string>>;
  setContent: React.Dispatch<React.SetStateAction<string>>;
  setValue: React.Dispatch<React.SetStateAction<string>>;
  setOnConfirm: React.Dispatch<React.SetStateAction<() => void>>;
}
