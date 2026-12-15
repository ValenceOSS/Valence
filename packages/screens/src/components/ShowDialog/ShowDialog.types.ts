import type { CastMember } from '@ValenceScreens/components/CastGrid/CastGrid.types';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { ShowSummary } from '@ValenceContracts/schemas/Show';

type ShowDialogProps = {
  show: ShowSummary | null;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  onPlay: (media: MediaSummary, startSeconds: number) => void;
  onShuffle?: (episode: MediaSummary) => void;
  onInspect?: (media: MediaSummary) => void;
  onOpenShow?: (media: MediaSummary) => void;
  onShare?: (show: ShowSummary) => void;
  watchedFractionFor?: (mediaId: string) => number | undefined;
  resumeFor?: (mediaId: string) => number | null;
  isFinished?: (mediaId: string) => boolean;
  onRate?: (show: ShowSummary, stars: number | null) => void;
  onMarkWatched?: (episodes: readonly MediaSummary[], isWatched: boolean) => void;
  onRequestMore?: (tmdbId: number, season?: number) => void;
  onAsk?: (asking: string) => void;
  onOpenPerson?: (member: CastMember) => void;
  onSwitchCopy?: (show: ShowSummary) => void;
};

export type { ShowDialogProps };
