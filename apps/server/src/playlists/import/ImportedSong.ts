type ImportedSong = {
  title: string;
  artist: string;
  album: string | null;
  albumType?: 'single' | 'ep';
  seconds?: number;
  coverUrl?: string | null;
  appleArtists?: { name: string; id: string }[];
  appleSong?: { id: string; store: string };
};

type ImportedList = {
  name: string | null;
  songs: ImportedSong[];
  skipped: number;
};

export type { ImportedList, ImportedSong };
