import type { ReactNode } from 'react';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { PartyPlayback } from '@ValenceClient/party/PartyPlayback';
import type { StillWatchingAsk } from '@ValenceScreens/components/VideoPlayer/components/PausedScreen/PausedScreen.types';

type VideoPlayerProps = {
  media: Pick<MediaSummary, 'id' | 'title' | 'durationSeconds'> &
    Partial<
      Pick<
        MediaSummary,
        | 'seriesTitle'
        | 'seasonNumber'
        | 'episodeNumber'
        | 'hasPoster'
        | 'hasLogo'
        | 'year'
        | 'releaseDate'
        | 'extraKind'
        | 'libraryId'
      >
    >;
  isImmersive?: boolean;
  startSeconds?: number;
  onClose: () => void;
  onProgress?: (positionSeconds: number, durationSeconds: number) => void;
  onEnded?: () => void;
  episodes?: MediaSummary[];
  following?: MediaSummary | null;
  onSelectEpisode?: (episode: MediaSummary) => void;
  willCarryOn?: boolean;
  stillWatching?: StillWatchingAsk;
  watchedFractionFor?: (mediaId: string) => number | undefined;
  shuffle?: { isOn: boolean; onToggle: () => void };
  party?: PartyPlayback;
  partyNotice?: string | null;
  renderPartyMenu?: (options: {
    isHidden: boolean;
    isPlaying: boolean;
    onOpenChange: (isOpen: boolean) => void;
  }) => ReactNode;
  keptDownloadId?: string;
  onScreen?: {
    onOpenPerson: (personId: number, atSeconds: number) => void;
    onOpenAlbum: (albumId: string, atSeconds: number) => void;
  };
};

type PlayerState = 'starting' | 'playing' | 'reconnecting' | 'failed';

export type { PlayerState, VideoPlayerProps };
