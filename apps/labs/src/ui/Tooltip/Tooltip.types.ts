import type { ReactElement, ReactNode, RefObject } from 'react';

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

type TooltipPoint = { within: RefObject<Element | null>; x: number; y: number };

type TooltipAtProps = {
  at: TooltipPoint | null;
  label?: string;
  detail?: string;
  children?: ReactNode;
  look?: 'tooltip' | 'panel';
  side?: TooltipSide;
  offset?: number;
};

export type { TooltipAtProps, TooltipPoint, TooltipGroupProps, TooltipProps, TooltipScopeProps, TooltipSide, TooltipWords };
