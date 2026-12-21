type AgeRatingSystem =
  | 'bbfc'
  | 'us'
  | 'mpa'
  | 'tv'
  | 'ifco'
  | 'acb'
  | 'fsk'
  | 'kijkwijzer'
  | 'icaa';

type AgeRatingProps = {
  rating: string;
  system?: AgeRatingSystem | null | undefined;
  size?: 'sm' | 'md' | 'lg' | undefined;
  label?: string | undefined;
  className?: string | undefined;
};

export type { AgeRatingProps, AgeRatingSystem };
