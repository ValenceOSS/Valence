import type { ReactNode } from 'react';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MusicAlbum } from '@ValenceContracts/schemas/Music';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import type { MusicPlayer } from '@ValenceClient/music/createMusicPlayer';

type MusicFeatured =
  | { kind: 'album'; album: MusicAlbum; eyebrow: string }
  | { kind: 'mix'; mix: MusicMixSummary; eyebrow: string }
  | { kind: 'release'; title: CatalogueTitle; eyebrow: string };

type MusicFeatureProps = {
  slides: readonly MusicFeatured[];
  onAsk?: (asking: string) => void;
  corner?: ReactNode;
  player?: MusicPlayer;
};

export type { MusicFeatured, MusicFeatureProps };
