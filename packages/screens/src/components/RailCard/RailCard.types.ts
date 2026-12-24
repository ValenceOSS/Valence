import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';

type RailCardShape = 'poster' | 'wide';

type RailCardBadge = { label: string; tone: BadgeTone; hint?: string | undefined };

type RailCardProps = {
  media: MediaSummary;
  copies?: readonly MediaSummary[];
  watchedFraction?: number;
  unwatchedCount?: number;
  onPlay: (media: MediaSummary, startSeconds: number) => void;
  onInspect: (media: MediaSummary) => void;
  resumeSeconds?: number;
  onOpenShow?: (media: MediaSummary) => void;
  isKept?: boolean;
  onToggleKept?: (media: MediaSummary) => void;
  onHide?: (media: MediaSummary) => void;
  onDismiss?: (media: MediaSummary) => void;
  isSeries?: boolean;
  shape?: RailCardShape;
  look?: 'card' | 'art';
  drawsLarge?: boolean;
  growsOnHover?: boolean;
  isLazy?: boolean;
  flag?: string;
  badges?: readonly (string | RailCardBadge)[];
};

export type { RailCardBadge, RailCardProps, RailCardShape };
