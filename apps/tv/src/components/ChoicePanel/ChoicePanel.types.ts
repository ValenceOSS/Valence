import type { ReactNode } from 'react';
import type { KeylineIcon } from '@ValenceTv/components/Icon/Icon.types';

type Choice = {
  id: string;
  label: string;
  icon?: KeylineIcon;
  above?: ReactNode;
  detail?: string;
  isCurrent: boolean;
  isSet?: boolean;
};

type ChoicePanelProps = {
  title: string;
  choices: readonly Choice[];
  onChoose: (id: string) => void;
  onClose?: () => void;
  isMultiple?: boolean;
  startsOn?: string;
};

export type { Choice, ChoicePanelProps };
