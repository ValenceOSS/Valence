import type { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactElement, ReactNode, RefObject } from 'react';

type TooltipSide = 'top' | 'bottom' | 'inline-start' | 'inline-end';

type TooltipWords = {
  label: string;
  detail?: string | undefined;
  keys?: string | readonly string[] | undefined;
};

type TooltipProps = TooltipWords & {
  children: ReactElement;
  side?: TooltipSide | undefined;
  disabled?: boolean | undefined;
  open?: boolean | undefined;
  delay?: number | undefined;
  arrow?: boolean | undefined;
};

type TooltipScopeProps = { children: ReactNode };

type TooltipGroupProps = {
  children: ReactNode;
  side?: TooltipSide | undefined;
  delay?: number | undefined;
  arrow?: boolean | undefined;
};

type TooltipPoint = { within: RefObject<Element | null>; x: number; y: number };

type TooltipAtProps = {
  at: TooltipPoint | null;
  label?: string | undefined;
  detail?: string | undefined;
  children?: ReactNode | undefined;
  look?: 'tooltip' | 'panel' | undefined;
  side?: TooltipSide | undefined;
  offset?: number | undefined;
};

type TooltipGroupState = { handle: BaseTooltip.Handle<TooltipWords>; delay: number };

export type {
  TooltipAtProps,
  TooltipPoint,
  TooltipGroupProps,
  TooltipGroupState,
  TooltipProps,
  TooltipScopeProps,
  TooltipSide,
  TooltipWords,
};
