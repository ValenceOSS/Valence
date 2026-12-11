import type { ReactNode } from 'react';
import type { QueueSource } from '@ValenceClient/music/playQueue';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import type { ScreenRows } from '@ValenceMobile/components/Screen/Screen.types';

type ATrackListMissingSong = {
  key: string;
  before: number;
  title: string;
  artist: string;
  coverUrl: string | null;
  previewUrl?: string | null;
  asksForTheSong?: boolean;
  isRequested?: boolean;
  onChoose?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  onArtist?: (() => void) | undefined;
  onAlbum?: (() => void) | undefined;
};

type ATrackListProps = {
  tracks: readonly MusicTrack[];
  source: QueueSource;
  isOrdered?: boolean;
  isAnAlbum?: boolean;
  onAlbum: (albumId: string) => void;
  onArtist: (artistId: string) => void;
  onPlaylist?: (playlistId: string) => void;
  editing?: {
    onRemove: (at: number) => void;
    onMove: (from: number, to: number) => void;
  };
  missing?: readonly ATrackListMissingSong[];
  drawnIn?: (rows: ScreenRows) => ReactNode;
};

export type { ATrackListMissingSong, ATrackListProps };
