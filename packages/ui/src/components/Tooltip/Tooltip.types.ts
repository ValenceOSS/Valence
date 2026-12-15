import type { ReactElement } from 'react';

type ControlProperties = Record<string, string | number | boolean | object | null | undefined>;

type TooltipProps = {
  label: string;
  detail?: string | undefined;
  keys?: readonly string[];
  children: ReactElement<ControlProperties>;
  side?: 'top' | 'bottom' | 'left' | 'right';
  isDisabled?: boolean;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  delayMilliseconds?: number;
};

export type { TooltipProps };
