import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type RailCardExtra = {
  id: string;
  label: string;
  icon: Glyph;
  closes: boolean;
  onChoose: () => void;
};

type RailCardDetailsProps = {
  media: MediaSummary;
  isSeries: boolean;
  unwatchedCount?: number | undefined;
  isSeenThrough: boolean;
  shownFraction?: number | undefined;
  resumeSeconds?: number | undefined;
  extras: readonly RailCardExtra[];
  onPlay: (media: MediaSummary, startSeconds: number) => void;
  onOpenShow?: ((media: MediaSummary) => void) | undefined;
};

export type { RailCardDetailsProps, RailCardExtra };
