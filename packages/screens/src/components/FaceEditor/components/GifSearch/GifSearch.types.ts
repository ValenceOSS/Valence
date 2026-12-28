import type { Gif } from '@ValenceContracts/schemas/Gif';

type GifSearchProps = {
  onPick: (gif: Gif) => void;
};

export type { GifSearchProps };
