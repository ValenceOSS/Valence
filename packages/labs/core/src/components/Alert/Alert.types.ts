import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type AlertTone = 'quiet' | 'info' | 'success' | 'warning' | 'error';

type AlertProps = {
  title: string;
  children?: ReactNode | undefined;
  tone?: AlertTone | undefined;
  icon?: Glyph | undefined;
  action?: { label: string; onPress: () => void };
  className?: string | undefined;
};

export type { AlertProps, AlertTone };
