import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type ListProps = {
  children: ReactNode;
  inset?: boolean | undefined;
  className?: string | undefined;
};

type ListRowProps = {
  title: string;
  description?: ReactNode | undefined;
  info?: ReactNode | undefined;
  icon?: Glyph | undefined;
  media?: ReactNode | undefined;
  inline?: boolean | undefined;
  children?: ReactNode | undefined;
  marked?: boolean | undefined;
  className?: string | undefined;
};

type ListGroupProps = {
  title: string;
  description?: ReactNode | undefined;
  children: ReactNode;
  className?: string | undefined;
};

type ListFactProps = { label: string; swatch?: string | undefined; children: ReactNode };

type ListHeadingProps = { children: ReactNode };

type ListNoteProps = { children: ReactNode; tone?: 'muted' | 'error' | undefined };

export type {
  ListFactProps,
  ListGroupProps,
  ListHeadingProps,
  ListNoteProps,
  ListProps,
  ListRowProps,
};
