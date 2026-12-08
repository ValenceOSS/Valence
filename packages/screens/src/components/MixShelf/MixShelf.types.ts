import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import type { ShelfReach } from '@ValenceScreens/components/MusicShelf/MusicShelf.types';

type MixShelfProps = {
  heading: string;
  about?: string;
  reach?: ShelfReach;
  mixes: readonly MusicMixSummary[];
};

export type { MixShelfProps };
