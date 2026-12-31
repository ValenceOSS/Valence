type AnAccountPanelProps = {
  panel: string;
  onBack: () => void;
  onOpen: (panel: string) => void;
  onWatch: (mediaId: string, startSeconds: number) => void;
  onRead: (bookId: string) => void;
};

export type { AnAccountPanelProps };
