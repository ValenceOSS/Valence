import type { JSX } from 'react';

type KeylineIcon = (props: { size?: number; color?: string }) => JSX.Element;

type IconProps = {
  of: KeylineIcon;
  size?: number;
  colour: string;
};

export type { IconProps, KeylineIcon };
