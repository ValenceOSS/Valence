import type { ReactNode } from 'react';

type CustomWaitProps = {
  label: string;
  value: number | null;
  most: number;
  hasFocusOnMount: boolean;
  onCommit: (minutes: number) => void;
  menu?: ReactNode | undefined;
};

export type { CustomWaitProps };
