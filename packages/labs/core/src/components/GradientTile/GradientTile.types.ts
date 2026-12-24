type GradientTileProps = {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  fromLabel?: string | undefined;
  toLabel?: string | undefined;
  className?: string | undefined;
};

export type { GradientTileProps };
