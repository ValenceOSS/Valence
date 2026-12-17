import type { ReactNode } from 'react';

type SliderLook = {
  min?: number;
  max: number;
  step?: number;
  tone?: 'page' | 'overlay';
  slim?: boolean;
  revealHandle?: boolean;
  valueLabel?: (value: number) => string;
  renderPreview?: (value: number) => ReactNode;
  notches?: readonly number[];
  stretches?: readonly { from: number; to: number }[];
  disabled?: boolean;
  name?: string;
  className?: string;
  'aria-label': string;
};

type SingleSliderProps = SliderLook & {
  range?: false;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
};

type RangeSliderProps = SliderLook & {
  range: true;
  handleLabels: readonly [string, string];
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onValueChange?: (value: [number, number]) => void;
  onValueCommit?: (value: [number, number]) => void;
};

type SliderProps = SingleSliderProps | RangeSliderProps;

export type { RangeSliderProps, SingleSliderProps, SliderProps };
