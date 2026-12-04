import type { AudioPlaces } from '@ValenceMobile/components/TheLibrary/components/TheMusic/TheMusic.types';

type TheAudioHomeProps = AudioPlaces & {
  onAllAlbums: () => void;
  onAllCompilations?: () => void;
  onMakePlaylist: () => void;
};

export type { TheAudioHomeProps };
