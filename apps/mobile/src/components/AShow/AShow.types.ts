type AShowProps = {
  libraryId: string;
  showId: string;
  onWatch: (mediaId: string, startSeconds: number) => void;
  onShuffle?: (mediaId: string) => void;
  onLookAt: (mediaId: string) => void;
  onLookAtShow: (libraryId: string, showId: string) => void;
  onBack: () => void;
  onRequestMore?: (tmdbId: number, season?: number) => void;
  onToTheRemote?: () => void;
};

export type { AShowProps };
