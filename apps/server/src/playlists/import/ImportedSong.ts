type ImportedSong = {
  title: string;
  artist: string;
  album: string | null;
};

type ImportedList = {
  name: string | null;
  songs: ImportedSong[];
  skipped: number;
};

export type { ImportedList, ImportedSong };
