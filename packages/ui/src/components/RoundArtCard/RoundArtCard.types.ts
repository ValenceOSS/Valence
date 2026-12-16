type RoundArtCardProps = {
  title: string;
  imageUrl?: string;
  logoUrl?: string;
  onSelect: () => void;
  href?: string;
  isLazy?: boolean;
  className?: string;
};

export type { RoundArtCardProps };
