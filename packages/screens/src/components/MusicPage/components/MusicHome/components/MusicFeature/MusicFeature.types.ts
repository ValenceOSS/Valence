import type { MusicAlbum } from '@ValenceContracts/schemas/Music';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import type { MusicPlayer } from '@ValenceClient/music/createMusicPlayer';

type MusicFeatured =
  | { kind: 'album'; album: MusicAlbum; eyebrow: string }
  | { kind: 'mix'; mix: MusicMixSummary; eyebrow: string };

type MusicFeatureProps = {
  featured: MusicFeatured | null;
  player?: MusicPlayer;
};

export type { MusicFeatured, MusicFeatureProps };
