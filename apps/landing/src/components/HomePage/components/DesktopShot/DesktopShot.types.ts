import type { ReactNode } from 'react';
import type { ShellSection } from '@ValenceScreens/components/AppShell/AppShell.types';

type DesktopShotProps = {
  isShown: boolean;
  className?: string;
  here?: ShellSection;
  children?: ReactNode;
};

export type { DesktopShotProps };
