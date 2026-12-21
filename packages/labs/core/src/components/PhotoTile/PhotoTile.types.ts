type Photo = {
  id: string;
  src: string;
  large?: string | undefined;
  width: number;
  height: number;
  alt: string;
  placeholder?: string | undefined;
  kind?: 'photo' | 'video' | 'live' | 'burst' | undefined;
  duration?: string | undefined;
  favourite?: boolean | undefined;
  tones?: readonly string[] | undefined;
};

type PhotoTileProps = {
  photo: Photo;
  selected?: boolean | undefined;
  selecting?: boolean | undefined;
  selectLabel?: string | undefined;
  onOpen?: (() => void) | undefined;
  onToggle?: ((range: boolean) => void) | undefined;
  onPaintStart?: (() => void) | undefined;
  onPaintOver?: (() => void) | undefined;
  className?: string | undefined;
};

export type { Photo, PhotoTileProps };
