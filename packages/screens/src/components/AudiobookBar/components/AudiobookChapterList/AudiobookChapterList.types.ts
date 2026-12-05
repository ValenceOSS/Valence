import type {
  AudiobookPlayer,
  AudiobookPlayerState,
} from '@ValenceClient/books/createAudiobookPlayer';

type AudiobookChapterListProps = {
  state: AudiobookPlayerState;
  player: AudiobookPlayer;
};

export type { AudiobookChapterListProps };
