import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import type { Share } from '@ValenceContracts/schemas/Share';

/**
 * Where a link's poster or cover is: a book's cover, or the poster a film or programme is shown
 * by, the programme's own for an episode.
 *
 * @param share - The link.
 * @returns The picture's address on the server, or nothing where there is none.
 */
const posterOfShare = (share: Share): string | null =>
  share.kind === 'book' && share.bookId !== null
    ? bookCoverUrl(share.bookId)
    : share.artworkMediaId === null
      ? null
      : artworkUrl(share.artworkMediaId, 'poster', {
          isOfTitle: share.kind === 'series' || share.episode !== null,
          size: 'small',
        });

export { posterOfShare };
