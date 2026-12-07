import type { ReactNode } from 'react';

type ChoiceRowProps = {
  label: string;
  about: ReactNode;
  lead: ReactNode;
  onChoose: () => void;
  isDisabled?: boolean;
};

export type { ChoiceRowProps };
