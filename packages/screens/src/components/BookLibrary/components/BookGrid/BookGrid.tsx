import { VirtualGrid } from "@ValenceLabs/core/components/VirtualGrid/VirtualGrid";
import { RailCardRest } from "@ValenceScreens/components/RailCard/components/RailCardRest/RailCardRest";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { placeInSeries } from "@ValenceClient/books/placeInSeries";
import { describeOnShelf } from "@ValenceScreens/components/BookRow/describeOnShelf";
import { useAudiobookCoverShape } from "@ValenceClient/books/useAudiobookCoverShape";
import { useCardOrigin } from "@ValenceScreens/linking/useCardOrigin";
import { BOOK_CARD_SIZES } from "@ValenceScreens/components/BookLibrary/BOOK_CARD_SIZES";
import { bookGridRowHeight } from "@ValenceScreens/components/BookLibrary/bookGridRowHeight";
import type { BookGridProps } from "@ValenceScreens/components/BookLibrary/components/BookGrid/BookGrid.types";

/**
 * Every book given, as a grid of covers that fills the width of the page, each under its year with
 * who wrote it beneath, and a book in a series wearing its place in it on its cover. Only the rows
 * on screen are drawn, so a library of thousands scrolls as smoothly as a shelf of ten.
 *
 * @param books - The books, in the order to show them.
 * @param label - What the grid holds, read out to anybody who cannot see it.
 * @param onOpen - Told which book was chosen.
 * @param size - How large the covers are drawn, as a viewer chose.
 * @param isHeard - Whether these are audiobooks rather than books to read, whose covers are tall.
 *   Audiobooks are drawn in the shape their libraries choose, square or a book's, each cover shown
 *   whole over a blur of itself where it is not that shape.
 */
const BookGrid = ({ books, label, onOpen, size = "medium", isHeard = false }: BookGridProps) => {
  const cardOrigin = useCardOrigin();
  const heardShape = useAudiobookCoverShape(isHeard ? books : []);
  const shape = isHeard ? heardShape : "poster";

  return (
    <VirtualGrid
      count={books.length}
      label={label}
      leastCardWidth={BOOK_CARD_SIZES[size].width}
      rowHeight={bookGridRowHeight(size, shape)}
    >
      {(at) => {
        const book = books[at];
        const place = book === undefined ? null : placeInSeries(book);

        if (book === undefined) {
          return null;
        }

        const { origin } = cardOrigin(book.libraryId);

        return (
          <RailCardRest
            key={book.id}
            title={book.title}
            shape={shape}
            fitsWhole={isHeard}
            imageUrl={bookCoverUrl(book.id)}
            {...(origin === undefined ? {} : { marks: [origin] })}
            subtitle={describeOnShelf(book)}
            {...(book.year === null ? {} : { eyebrow: book.year.toString() })}
            {...(place === null
              ? {}
              : { badges: [{ label: place.word, tone: "contrast" as const, hint: place.label }] })}
            isLazy
            onSelect={() => {
              onOpen(book);
            }}
          />
        );
      }}
    </VirtualGrid>
  );
};

BookGrid.displayName = "BookGrid";

export { BookGrid };
