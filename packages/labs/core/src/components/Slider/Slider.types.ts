import type { ReactNode } from 'react';

type SliderLook = {
  min?: number | undefined;
  max: number;
  step?: number | undefined;
  tone?: 'page' | 'overlay' | undefined;
  slim?: boolean | undefined;
  revealHandle?: boolean | undefined;
  valueLabel?: ((value: number) => string) | undefined;
  renderPreview?: ((value: number) => ReactNode) | undefined;
  notches?: readonly number[] | undefined;
  stretches?: readonly { from: number; to: number }[];
  disabled?: boolean | undefined;
  name?: string | undefined;
  className?: string | undefined;
  'aria-label': string;
};

type SingleSliderProps = SliderLook & {
  range?: false | undefined;
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number) => void) | undefined;
  onValueCommit?: ((value: number) => void) | undefined;
};

type RangeSliderProps = SliderLook & {
  range: true;
  handleLabels: readonly [string, string];
  value?: readonly [number, number] | undefined;
  defaultValue?: readonly [number, number] | undefined;
  onValueChange?: (value: [number, number]) => void;
  onValueCommit?: (value: [number, number]) => void;
};

type SliderProps = SingleSliderProps | RangeSliderProps;

export type { RangeSliderProps, SingleSliderProps, SliderProps };
