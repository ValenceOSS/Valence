import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type BadgeTone =
  | 'quiet'
  | 'accent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'working'
  | 'pending'
  | 'ended'
  | 'contrast'
  | 'overlay'
  | 'outline'
  | 'dashed';

type BadgeSize = 'xs' | 'sm' | 'md' | 'count' | 'tally';

type BadgeProps = {
  children?: ReactNode | undefined;
  tone?: BadgeTone | undefined;
  soft?: boolean | undefined;
  colour?: string | undefined;
  icon?: Glyph | null | undefined;
  label?: string | undefined;
  size?: BadgeSize | undefined;
  workingLabel?: string | undefined;
  shine?: boolean | undefined;
  className?: string | undefined;
};

export type { BadgeProps, BadgeSize, BadgeTone };
