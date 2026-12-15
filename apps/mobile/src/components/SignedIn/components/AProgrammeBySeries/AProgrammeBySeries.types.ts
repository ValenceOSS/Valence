type AProgrammeBySeriesProps = {
  seriesId: string;
  onWatch: (mediaId: string, startSeconds: number) => void;
  onShuffle?: (mediaId: string) => void;
  onLookAt: (mediaId: string) => void;
  onLookAtShow: (libraryId: string, showId: string) => void;
  onBack: () => void;
  onRequestMore?: (tmdbId: number) => void;
};

export type { AProgrammeBySeriesProps };
