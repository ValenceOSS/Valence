import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { seriesAuthors } from "@ValenceClient/books/seriesAuthors";
import { RailCardRest } from "@ValenceScreens/components/RailCard/components/RailCardRest/RailCardRest";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { describeOnShelf } from "@ValenceScreens/components/BookRow/describeOnShelf";
import { gatherSeries } from "@ValenceClient/books/gatherSeries";
import { placeInSeries } from "@ValenceClient/books/placeInSeries";
import { useAudiobookCoverShape } from "@ValenceClient/books/useAudiobookCoverShape";
import { useCardOrigin } from "@ValenceScreens/linking/useCardOrigin";
import type { BookRowProps } from "@ValenceScreens/components/BookRow/BookRow.types";
import { t } from "@ValenceI18n/t";

const SQUARE_LANES =
  "[--rail-lane:var(--music-lane,1rem)] sm:[--rail-lane:var(--music-lane,1.5rem)]";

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
  const isSquare = isHeard && heardShape === "square";

  return (
    <Rail title={title} cards="poster" {...(isSquare ? { className: SQUARE_LANES } : {})}>
      {(onOpenSeries === undefined
        ? books.map((book) => ({ kind: "book" as const, book }))
        : gatherSeries(books)
      ).map((shown) => {
        if (shown.kind === "series") {
          const { series } = shown;
          const [first] = series.books;
          const authors = seriesAuthors(series);
          const origin = first === undefined ? undefined : cardOrigin(first.libraryId).origin;

          return (
            <RailCardRest
              key={`series-${series.name}`}
              title={series.name}
              shape="poster"
              {...(first === undefined ? {} : { imageUrl: bookCoverUrl(first.id) })}
              {...(origin === undefined ? {} : { marks: [origin] })}
              subtitle={[t("common.count.books", { count: series.books.length }), ...authors].join(
                " · ",
              )}
              onSelect={() => {
                onOpenSeries?.(series);
              }}
            />
          );
        }

        const { book } = shown;
        const where = progress?.get(book.id);
        const place = placeInSeries(book);
        const { origin } = cardOrigin(book.libraryId);

        return (
          <RailCardRest
            key={book.id}
            title={book.title}
            shape={isSquare ? "square" : "poster"}
            fitsWhole={isHeard}
            imageUrl={bookCoverUrl(book.id)}
            {...(origin === undefined ? {} : { marks: [origin] })}
            subtitle={where?.detail ?? describeOnShelf(book)}
            {...(where === undefined ? {} : { watchedFraction: where.fraction })}
            {...(book.year === null ? {} : { eyebrow: book.year.toString() })}
            {...(place === null
              ? {}
              : { badges: [{ label: place.word, tone: "contrast" as const, hint: place.label }] })}
            onSelect={() => {
              onOpen(book);
            }}
          />
        );
      })}
    </Rail>
  );
};

BookRow.displayName = "BookRow";

export { BookRow };
