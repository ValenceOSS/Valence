import type { ReactNode } from 'react';

type AccountPaneProps = {
  title: string;
  children: ReactNode;
  list?: ReactNode;
  onCloseList?: () => void;
};

export type { AccountPaneProps };
