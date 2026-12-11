import type { MusicTrack } from '@ValenceContracts/schemas/Music';

type TrackListMissingSong = {
  key: string;
  before: number;
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  seconds?: number | null;
  previewUrl?: string | null;
  isRequested?: boolean;
  onChoose?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  onFind?: (() => void) | undefined;
  onBlock?: (() => void) | undefined;
  onArtist?: (() => void) | undefined;
  onAlbum?: (() => void) | undefined;
};

type TrackListProps = {
  hasHeading?: boolean;
  label: string;
  tracks: readonly MusicTrack[];
  onPlay: (index: number) => void;
  showsAlbum?: boolean;
  showsArtwork?: boolean;
  numbering?: 'track' | 'position';
  onRemove?: (index: number) => void;
  onUnlink?: (index: number) => void;
  onMove?: (index: number, direction: 'up' | 'down') => void;
  onReorder?: (from: number, to: number) => void;
  missing?: readonly TrackListMissingSong[];
  isAlwaysVirtual?: boolean;
};

export type { TrackListMissingSong, TrackListProps };
