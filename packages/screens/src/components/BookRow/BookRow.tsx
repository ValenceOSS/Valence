import { Rail } from '@ValenceUI/Rail';
import { seriesAuthors } from '@ValenceClient/books/seriesAuthors';
import { MediaCard } from '@ValenceUI/MediaCard';
import { RevealItem } from '@ValenceUI/RevealItem';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { describeOnShelf } from '@ValenceScreens/components/BookRow/describeOnShelf';
import { gatherSeries } from '@ValenceClient/books/gatherSeries';
import { placeInSeries } from '@ValenceClient/books/placeInSeries';
import { useAudiobookCoverShape } from '@ValenceScreens/books/useAudiobookCoverShape';
import { useCardOrigin } from '@ValenceScreens/linking/useCardOrigin';
import type { BookRowProps } from './BookRow.types';
import { sayCount } from '@ValenceI18n/sayCount';

const SQUARE_LANES =
  '[--rail-lane:var(--music-lane,1rem)] sm:[--rail-lane:var(--music-lane,1.5rem)]';

/**
 * A row of books drawn the way the rest of the library is drawn.
 *
 * The cards are the poster shape rather than the wide one, because a book is taller than it is
 * across: the covers in this library measure 3311 by 4717, which is a shade taller than two by three
 * and nothing like the shape a film is shown in.
 *
 * Under a comic goes how many chapters it has, which is what somebody picking a volume wants to know;
 * under an ebook goes who wrote it, since an ebook is a single file and "1 chapter" says nothing.
 * Where somebody is partway through a book, the card says how far and draws the bar a film's does.
 *
 * A book in a series wears its place in it on its cover. Given somewhere to open a series, the books
 * that are one series are gathered into a single card, wearing its first book's cover and saying how
 * many books it holds, where its first book would have been.
 *
 * @param title - What to call the row.
 * @param books - The books in it.
 * @param progress - How far through each book somebody is, where they have started it.
 * @param onOpen - Told which book was chosen.
 * @param onOpenSeries - Told which series was chosen, which gathers each series into one card.
 * @param isHeard - Whether these are audiobooks, drawn in the shape their libraries choose, square
 *   or a book's, each cover shown whole over a blur of itself where it is not that shape.
 */
const BookRow = ({
  title,
  books,
  progress,
  onOpen,
  onOpenSeries,
  isHeard = false,
}: BookRowProps) => {
  const cardOrigin = useCardOrigin();
  const heardShape = useAudiobookCoverShape(isHeard ? books : []);
  const isSquare = isHeard && heardShape === 'square';

  return (
    <Rail
      title={title}
      {...(isSquare
        ? {
            sizesCards: true,
            cards: 'large' as const,
            className: SQUARE_LANES,
          }
        : {})}
    >
      {(onOpenSeries === undefined
        ? books.map((book) => ({ kind: 'book' as const, book }))
        : gatherSeries(books)
      ).map((shown, at) => {
        if (shown.kind === 'series') {
          const { series } = shown;
          const [first] = series.books;
          const authors = seriesAuthors(series);

          return (
            <RevealItem key={`series-${series.name}`} index={at} className="shrink-0">
              <MediaCard
                title={series.name}
                shape="poster"
                {...(first === undefined ? {} : { imageUrl: bookCoverUrl(first.id) })}
                {...(first === undefined ? {} : cardOrigin(first.libraryId))}
                subtitle={[sayCount('common.count.books', series.books.length), ...authors].join(
                  ' · ',
                )}
                onSelect={() => {
                  onOpenSeries?.(series);
                }}
                className="w-40"
              />
            </RevealItem>
          );
        }

        const { book } = shown;
        const where = progress?.get(book.id);
        const place = placeInSeries(book);

        return (
          <RevealItem key={book.id} index={at} className="shrink-0">
            <MediaCard
              title={book.title}
              shape={isSquare ? 'square' : 'poster'}
              {...(isHeard ? { fitsWhole: true } : {})}
              imageUrl={bookCoverUrl(book.id)}
              {...cardOrigin(book.libraryId)}
              subtitle={where?.detail ?? describeOnShelf(book)}
              {...(where === undefined ? {} : { watchedFraction: where.fraction })}
              {...(book.year === null ? {} : { eyebrow: book.year.toString() })}
              {...(place === null ? {} : { badges: [{ label: place.word, hint: place.label }] })}
              onSelect={() => {
                onOpen(book);
              }}
              className={isSquare ? 'w-full' : 'w-40'}
            />
          </RevealItem>
        );
      })}
    </Rail>
  );
};

BookRow.displayName = 'BookRow';

export { BookRow };
