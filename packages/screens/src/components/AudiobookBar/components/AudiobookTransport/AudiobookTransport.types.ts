import type {
  AudiobookPlayer,
  AudiobookPlayerState,
} from '@ValenceClient/books/createAudiobookPlayer';

type AudiobookTransportProps = {
  state: AudiobookPlayerState;
  player: AudiobookPlayer;
};

export type { AudiobookTransportProps };
