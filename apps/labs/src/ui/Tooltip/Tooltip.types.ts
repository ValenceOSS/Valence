import type { ReactElement, ReactNode } from 'react';

type TooltipSide = 'top' | 'bottom' | 'inline-start' | 'inline-end';

type TooltipWords = {
  label: string;
  detail?: string;
  keys?: string | readonly string[];
};

type TooltipProps = TooltipWords & {
  children: ReactElement;
  side?: TooltipSide;
  disabled?: boolean;
  open?: boolean;
  delay?: number;
  arrow?: boolean;
};

type TooltipScopeProps = { children: ReactNode };

type TooltipGroupProps = {
  children: ReactNode;
  side?: TooltipSide;
  delay?: number;
  arrow?: boolean;
};

export type { TooltipGroupProps, TooltipProps, TooltipScopeProps, TooltipSide, TooltipWords };
