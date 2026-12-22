import type { ReactNode } from 'react';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';

type ABookAboutProps = {
  bookId?: string;
  title: string;
  author: string | null;
  overview: string | null;
  subjects?: readonly string[];
  onAsk?: (kind: MediaRequestKind, id: string) => void;
  rating?: ReactNode;
};

export type { ABookAboutProps };
