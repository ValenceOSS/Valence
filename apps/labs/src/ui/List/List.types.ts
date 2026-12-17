import type { ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type ListProps = { children: ReactNode; inset?: boolean; className?: string };

type ListRowProps = { title: string; description?: ReactNode; icon?: Glyph; children?: ReactNode; marked?: boolean; className?: string };

type ListGroupProps = { title: string; description?: ReactNode; children: ReactNode; className?: string };

type ListFactProps = { label: string; swatch?: string; children: ReactNode };

type ListHeadingProps = { children: ReactNode };

type ListNoteProps = { children: ReactNode };

export type { ListFactProps, ListGroupProps, ListHeadingProps, ListNoteProps, ListProps, ListRowProps };
