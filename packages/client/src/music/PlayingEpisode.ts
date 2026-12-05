type PlayingEpisode = {
  key: string;
  showKey: string;
  title: string;
  showTitle: string;
  artworkUrl: string | null;
  audioUrl: string;
  durationSeconds: number | null;
};

export type { PlayingEpisode };
