import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type EmptyStateAction = {
  label: string;
  onPress: () => void;
  icon?: Glyph | undefined;
  loading?: boolean | undefined;
};

type EmptyStateProps = {
  icon: Glyph;
  title: string;
  detail?: string | undefined;
  action?: EmptyStateAction | undefined;
  secondary?: EmptyStateAction | undefined;
  size?: 'compact' | 'section' | 'page' | undefined;
  tone?: 'quiet' | 'error' | undefined;
  footnote?: string | undefined;
  className?: string | undefined;
};

export type { EmptyStateAction, EmptyStateProps };
