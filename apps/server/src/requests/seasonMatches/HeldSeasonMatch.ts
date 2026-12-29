type HeldSeasonMatch = {
  showId: string;
  season: number;
  setAt: Date;
  files: { mediaId: string; path: string; episode: number | null }[];
};

export type { HeldSeasonMatch };
