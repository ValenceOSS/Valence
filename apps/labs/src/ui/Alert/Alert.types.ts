import type { ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type AlertTone = 'quiet' | 'info' | 'success' | 'warning' | 'error';

type AlertProps = {
  title: string;
  children?: ReactNode;
  tone?: AlertTone;
  icon?: Glyph;
  action?: { label: string; onPress: () => void };
  className?: string;
};

export type { AlertProps, AlertTone };
