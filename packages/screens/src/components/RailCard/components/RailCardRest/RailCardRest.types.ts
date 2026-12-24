import type { ReactNode } from 'react';
import type { CardOrigin } from '@ValenceScreens/linking/CardOrigin';
import type {
  RailCardBadge,
  RailCardShape,
} from '@ValenceScreens/components/RailCard/RailCard.types';

type RailCardRestProps = {
  title: string;
  eyebrow?: string | undefined;
  subtitle: ReactNode;
  shape: RailCardShape | 'square';
  fitsWhole?: boolean | undefined;
  imageUrl?: string | undefined;
  badges?: readonly (string | RailCardBadge)[] | undefined;
  marks?: readonly CardOrigin[] | undefined;
  count?: number | undefined;
  countLabel?: string | undefined;
  watchedFraction?: number | undefined;
  href?: string | undefined;
  onSelect: () => void;
  isLazy?: boolean | undefined;
};

export type { RailCardRestProps };
