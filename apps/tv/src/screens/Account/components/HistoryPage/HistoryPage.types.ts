type HistoryPageProps = {
  onOpen: (wanted: { kind: 'film' | 'show'; mediaId: string; seriesId?: string | null }) => void;
  onHistory: () => void;
  onTop: () => void;
  onBelow: () => void;
  isReady: boolean;
};

export type { HistoryPageProps };
