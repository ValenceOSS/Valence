import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Says how much a library holds in the words its kind is counted in: films, episodes, tracks,
 * books or audiobooks.
 *
 * @param kind - The kind of library.
 * @param count - How many things it holds.
 * @returns Such as `116 films` or `1,434 tracks`.
 */
const describeItemCount = (kind: LibraryKind, count: number): string => {
  switch (kind) {
    case 'movies':
      return sayCount('common.count.films', count);
    case 'shows':
    case 'anime':
      return sayCount('common.count.episodes', count);
    case 'music':
      return sayCount('common.count.tracks', count);
    case 'books':
      return sayCount('common.count.books', count);
    case 'audiobooks':
      return sayCount('screens.adminArea.librariesPanel.count.audiobooks', count);
  }
};

export { describeItemCount };
