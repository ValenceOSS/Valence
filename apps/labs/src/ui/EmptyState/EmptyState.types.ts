import type { Glyph } from '../Glyph';

type EmptyStateAction = { label: string; onPress: () => void; icon?: Glyph; loading?: boolean };

type EmptyStateProps = {
  icon: Glyph;
  title: string;
  detail?: string;
  action?: EmptyStateAction;
  secondary?: EmptyStateAction;
  size?: 'compact' | 'section' | 'page';
  tone?: 'quiet' | 'error';
  footnote?: string;
  className?: string;
};

export type { EmptyStateAction, EmptyStateProps };
