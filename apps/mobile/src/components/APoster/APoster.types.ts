type APosterProps = {
  title: string;
  year?: number | null;
  artwork: string | null;
  watched?: number;
  note?: string | null;
  count?: number;
  countLabel?: string;
  corner?: { word: string; label: string } | null;
  wide?: number;
  isStill?: boolean;
  detail?: string | null;
  origin?: { initial: string; colour: string; label: string } | null;
};

export type { APosterProps };
