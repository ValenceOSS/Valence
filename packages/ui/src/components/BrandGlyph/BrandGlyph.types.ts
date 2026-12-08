type BrandMarkName =
  | 'android'
  | 'apple'
  | 'brave'
  | 'chrome'
  | 'discord'
  | 'docker'
  | 'firefox'
  | 'github'
  | 'hitachi'
  | 'lg'
  | 'linux'
  | 'opera'
  | 'qbittorrent'
  | 'safari'
  | 'samsung'
  | 'toshiba'
  | 'transmission'
  | 'valence'
  | 'vivaldi'
  | 'windows';

type BrandGlyphProps = {
  of: BrandMarkName;
  size?: number;
  label?: string;
  className?: string;
};

export type { BrandGlyphProps, BrandMarkName };
