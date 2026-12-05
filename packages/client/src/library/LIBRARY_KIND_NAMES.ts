import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { say } from '@ValenceI18n/say';

const LIBRARY_KIND_NAMES: Readonly<Record<LibraryKind, string>> = {
  movies: say('common.movies'),
  shows: say('common.shows'),
  anime: say('common.anime'),
  music: say('common.music'),
  books: say('common.books'),
  audiobooks: say('screens.adminArea.cataloguePanel.audiobooks'),
};

export { LIBRARY_KIND_NAMES };
