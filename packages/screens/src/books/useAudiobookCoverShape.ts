import { useQuery } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';

/**
 * The shape to draw some audiobooks' covers in: a book's tall one where every library they come
 * from says its covers are book covers, and square otherwise, as audiobook art usually is — so a
 * row from two libraries that disagree keeps square cards, which show a tall cover whole as well.
 *
 * @param books - The audiobooks, each with the library it is in.
 * @returns The shape of card to draw them on.
 */
const useAudiobookCoverShape = (books: readonly { libraryId: string }[]): 'square' | 'poster' => {
  const libraries = useQuery(libraryQueries.all());
  const shapes = books.map(
    (book) =>
      libraries.data?.find((library) => library.id === book.libraryId)?.coverShape ?? 'square',
  );

  return shapes.length > 0 && shapes.every((shape) => shape === 'book') ? 'poster' : 'square';
};

export { useAudiobookCoverShape };
