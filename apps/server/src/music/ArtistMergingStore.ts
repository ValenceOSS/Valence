type SeparatedArtist = {
  libraryId: string;
  paths: string[];
};

type ArtistMergingStore = {
  listArtistAliases: (artistId: string) => Promise<string[] | null>;
  mergeArtists: (artistId: string, otherIds: readonly string[]) => Promise<boolean>;
  separateArtistAlias: (artistId: string, name: string) => Promise<SeparatedArtist | null>;
  matchArtist: (
    artistId: string,
    musicbrainzId: string | null,
  ) => Promise<{ artistId: string } | null>;
};

export type { ArtistMergingStore, SeparatedArtist };
