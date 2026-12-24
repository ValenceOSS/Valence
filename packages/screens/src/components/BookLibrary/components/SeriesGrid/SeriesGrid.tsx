import { useMemo } from 'react';
import { seriesAuthors } from '@ValenceClient/books/seriesAuthors';
import { VirtualGrid } from '@ValenceLabs/core/components/VirtualGrid/VirtualGrid';
import { RailCardRest } from '@ValenceScreens/components/RailCard/components/RailCardRest/RailCardRest';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { useAudiobookCoverShape } from '@ValenceClient/books/useAudiobookCoverShape';
import { useCardOrigin } from '@ValenceScreens/linking/useCardOrigin';
import { BOOK_CARD_SIZES } from '@ValenceScreens/components/BookLibrary/BOOK_CARD_SIZES';
import { bookGridRowHeight } from '@ValenceScreens/components/BookLibrary/bookGridRowHeight';
import type { SeriesGridProps } from './SeriesGrid.types';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Every series given, as a grid of cards the size and shape of the library's books: each wears its
 * first book's cover, with how many books it holds in the corner, its name beneath and who wrote it
 * under that. Only the rows on screen are drawn.
 *
 * @param series - The series, in the order to show them.
 * @param label - What the grid holds, read out to anybody who cannot see it.
 * @param onOpen - Told which series was chosen.
 * @param size - How large the covers are drawn, as a viewer chose.
 * @param isHeard - Whether these are series of audiobooks, drawn in the shape their libraries
 *   choose, each cover shown whole over a blur of itself where it is not that shape.
 */
const SeriesGrid = ({
  series,
  label,
  onOpen,
  size = 'medium',
  isHeard = false,
}: SeriesGridProps) => {
  const cardOrigin = useCardOrigin();
  const books = useMemo(() => series.flatMap((one) => one.books), [series]);
  const heardShape = useAudiobookCoverShape(isHeard ? books : []);
  const shape = isHeard ? heardShape : 'poster';

  return (
    <VirtualGrid
      count={series.length}
      label={label}
      leastCardWidth={BOOK_CARD_SIZES[size].width}
      rowHeight={bookGridRowHeight(size, shape)}
    >
      {(at) => {
        const one = series[at];
        const first = one?.books[0];

        if (one === undefined || first === undefined) {
          return null;
        }

        const { origin } = cardOrigin(first.libraryId);

        return (
          <RailCardRest
            key={one.name}
            title={one.name}
            shape={shape}
            fitsWhole={isHeard}
            imageUrl={bookCoverUrl(first.id)}
            {...(origin === undefined ? {} : { marks: [origin] })}
            subtitle={seriesAuthors(one).join(', ')}
            count={one.books.length}
            countLabel={sayCount('common.count.books', one.books.length)}
            isLazy
            onSelect={() => {
              onOpen(one);
            }}
          />
        );
      }}
    </VirtualGrid>
  );
};

SeriesGrid.displayName = 'SeriesGrid';

export { SeriesGrid };
