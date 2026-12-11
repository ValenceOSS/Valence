import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type MissingSongToAsk = {
  key: string;
  song: PlaylistMissingSong;
  coverUrl: string | null;
};

type MissingSongListProps = {
  songs: readonly MissingSongToAsk[];
  leftOut: ReadonlySet<string>;
  isAsking: boolean;
  onToggle: (key: string) => void;
};

export type { MissingSongListProps, MissingSongToAsk };
