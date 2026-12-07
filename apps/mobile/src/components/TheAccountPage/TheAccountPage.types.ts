type TheAccountPageProps = {
  panel: string;
  onBack: () => void;
  onWatch: (mediaId: string, startSeconds: number) => void;
  onRead: (bookId: string) => void;
};

export type { TheAccountPageProps };
