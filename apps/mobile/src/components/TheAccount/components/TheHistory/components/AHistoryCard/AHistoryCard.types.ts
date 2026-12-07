type AHistoryCardProps = {
  name: string;
  under: string | null;
  said: string;
  artwork: string | null;
  fraction: number | null;
  action: string;
  onAction: () => void;
  onForget: () => void;
};

export type { AHistoryCardProps };
