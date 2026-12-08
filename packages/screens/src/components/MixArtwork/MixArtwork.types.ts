import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';

type MixArtworkProps = {
  mix: Pick<MusicMixSummary, 'id' | 'kind' | 'title' | 'faces' | 'coverAlbumIds' | 'coverUrls'>;
  number?: number;
  reachesBeyond?: boolean;
  badge?: string;
};

export type { MixArtworkProps };
