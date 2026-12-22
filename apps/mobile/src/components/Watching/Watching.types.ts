import type { HeldFile } from '@ValenceContracts/schemas/HeldFile';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { WatchPartyState } from '@ValenceClient/party/useWatchParty';
import type { PlaybackProblem } from '@ValenceContracts/schemas/PlaybackProblem';

type WatchingProps = {
  mediaId: string;
  startSeconds?: number;
  onDone: () => void;
  onEnded?: () => void;
  seasons?: readonly { seasonNumber: number | null; episodes: readonly MediaSummary[] }[];
  onChooseEpisode?: (mediaId: string) => void;
  following?: MediaSummary | null;
  shuffle?: { isOn: boolean; onToggle: () => void };
  willCarryOn?: boolean;
  kept?: HeldFile;
  watchParty?: WatchPartyState;
  onLookAtPerson?: (personId: number) => void;
  onAlbum?: (albumId: string) => void;
};

type StoppedBy = { problem: PlaybackProblem; cause: string | null };

export type { StoppedBy, WatchingProps };
