type RoundArtCardProps = {
  title: string;
  imageUrl?: string | undefined;
  logoUrl?: string | undefined;
  onSelect: () => void;
  href?: string | undefined;
  isLazy?: boolean | undefined;
  className?: string | undefined;
};

export type { RoundArtCardProps };
