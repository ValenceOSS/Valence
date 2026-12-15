type HistoryCarryOn = {
  label: string;
  fraction: number | null;
  onPlay: () => void;
  onStartAgain?: () => void;
};

type HistoryRowProps = {
  name: string;
  under: string | null;
  said: string;
  isFinished: boolean;
  artwork: string | null;
  carryOn: HistoryCarryOn | null;
  onForget: () => void;
};

export type { HistoryCarryOn, HistoryRowProps };
