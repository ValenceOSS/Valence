type AgeRatingSystem = 'bbfc' | 'us' | 'mpa' | 'tv' | 'ifco' | 'acb' | 'fsk' | 'kijkwijzer' | 'icaa';

type AgeRatingProps = {
  rating: string;
  system?: AgeRatingSystem;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

export type { AgeRatingProps, AgeRatingSystem };
