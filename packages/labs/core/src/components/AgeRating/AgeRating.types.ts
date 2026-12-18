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
  system?: AgeRatingSystem | undefined;
  size?: 'sm' | 'md' | 'lg' | undefined;
  className?: string | undefined;
};

export type { AgeRatingProps, AgeRatingSystem };
