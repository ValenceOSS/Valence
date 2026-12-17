import type { ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type BadgeTone = 'quiet' | 'accent' | 'success' | 'warning' | 'error' | 'info' | 'working' | 'pending' | 'ended' | 'contrast' | 'overlay' | 'outline' | 'dashed';

type BadgeSize = 'xs' | 'sm' | 'md' | 'count' | 'tally';

type BadgeProps = {
  children?: ReactNode;
  tone?: BadgeTone;
  soft?: boolean;
  colour?: string;
  icon?: Glyph | null;
  label?: string;
  size?: BadgeSize;
  workingLabel?: string;
  shine?: boolean;
  className?: string;
};

export type { BadgeProps, BadgeSize, BadgeTone };
