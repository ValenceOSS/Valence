import type { VideoPlayer } from 'expo-video';
import type { OnScreen } from '@ValenceContracts/schemas/OnScreen';

type TheOnScreenProps = {
  onScreen: OnScreen;
  player: VideoPlayer;
  castAt: number | null;
  onLookAtPerson: (personId: number) => void;
  onAlbum: (albumId: string) => void;
  onClose: () => void;
};

export type { TheOnScreenProps };
