type RailCardArtProps = {
  title: string;
  imageUrl?: string | undefined;
  logoUrl?: string | undefined;
  flag?: string | undefined;
  watchedFraction?: number | undefined;
  href?: string | undefined;
  onSelect: () => void;
  isLazy?: boolean | undefined;
};

export type { RailCardArtProps };
