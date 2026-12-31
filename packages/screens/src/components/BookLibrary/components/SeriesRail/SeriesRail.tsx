import { useMemo } from "react";
import { seriesAuthors } from "@ValenceClient/books/seriesAuthors";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { RailCardRest } from "@ValenceScreens/components/RailCard/components/RailCardRest/RailCardRest";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { useAudiobookCoverShape } from "@ValenceClient/books/useAudiobookCoverShape";
import { useCardOrigin } from "@ValenceScreens/linking/useCardOrigin";
import type { SeriesRailProps } from "@ValenceScreens/components/BookLibrary/components/SeriesRail/SeriesRail.types";
import { t } from "@ValenceI18n/t";

/**
 * The series a library's books are in, as a row above the books themselves, the way the films page
 * sets its collections above its films: each wears its first book's cover, with how many books it
 * holds in the corner, its name beneath and who wrote it under that. It says nothing where there
 * are none.
 *
 * @param series - The series, in the order to show them.
 * @param onOpen - Told which series was chosen.
 * @param isHeard - Whether these are series of audiobooks, drawn in the shape their libraries
 *   choose, each cover shown whole over a blur of itself where it is not that shape.
 * @param className - Where the row sits.
 */
const SeriesRail = ({ series, onOpen, isHeard = false, className }: SeriesRailProps) => {
  const cardOrigin = useCardOrigin();
  const books = useMemo(() => series.flatMap((one) => one.books), [series]);
  const heardShape = useAudiobookCoverShape(isHeard ? books : []);
  const shape = isHeard ? heardShape : "poster";

  if (series.length === 0) {
    return null;
  }

  const title = t("common.series");

  return (
    <Rail
      title={title}
      count={series.length}
      cards={shape}
      turnLabels={{
        group: t("ui.rail.turnTitle", { title }),
        back: t("ui.rail.backAPageOfTitle", { title }),
        forward: t("ui.rail.forwardAPageOfTitle", { title }),
      }}
      {...(className === undefined ? {} : { className })}
    >
      {series.map((one) => {
        const first = one.books[0];
        const origin = first === undefined ? undefined : cardOrigin(first.libraryId).origin;

        return (
          <RailCardRest
            key={one.name}
            title={one.name}
            shape={shape}
            fitsWhole={isHeard}
            {...(first === undefined ? {} : { imageUrl: bookCoverUrl(first.id) })}
            {...(origin === undefined ? {} : { marks: [origin] })}
            subtitle={seriesAuthors(one).join(", ")}
            count={one.books.length}
            countLabel={t("common.count.books", { count: one.books.length })}
            onSelect={() => {
              onOpen(one);
            }}
          />
        );
      })}
    </Rail>
  );
};

SeriesRail.displayName = "SeriesRail";

export { SeriesRail };
