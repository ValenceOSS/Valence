import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { BookRow } from "@ValenceScreens/components/BookRow/BookRow";
import { SeriesDialog } from "@ValenceScreens/components/SeriesDialog/SeriesDialog";
import type { BookSeries } from "@ValenceClient/books/gatherSeries";
import type { BookRailProps } from "@ValenceScreens/components/BookRail/BookRail.types";
import { t } from "@ValenceI18n/t";

const WAITING = 6;

/**
 * One library's shelf of books, drawn as a row of them once they have been read off the server, with
 * a row of empty cards while they are on their way. The books that are one series share a card,
 * which opens onto the series in order.
 *
 * @param libraryId - Which shelf.
 * @param title - What to call it.
 * @param onOpen - Told which book somebody wants to read.
 */
const BookRail = ({ libraryId, title, onOpen }: BookRailProps) => {
  const asked = useQuery(bookQueries.inLibrary(libraryId));
  const [openSeries, setOpenSeries] = useState<BookSeries | null>(null);

  if (asked.isError) {
    return (
      <Rail title={title} cards="poster">
        <ErrorState
          size="compact"
          title={t("screens.bookRail.thatShelfCouldNotBeRead")}
          tryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </Rail>
    );
  }

  if (asked.data === undefined) {
    return (
      <Rail title={title} cards="poster">
        {Array.from({ length: WAITING }, (_, at) => (
          <Skeleton key={at} shape="card" className="aspect-[2/3] w-full" />
        ))}
      </Rail>
    );
  }

  if (asked.data.length === 0) {
    return null;
  }

  return (
    <>
      <BookRow title={title} books={asked.data} onOpen={onOpen} onOpenSeries={setOpenSeries} />

      <SeriesDialog
        series={openSeries}
        onClose={() => {
          setOpenSeries(null);
        }}
        onOpen={(book) => {
          setOpenSeries(null);
          onOpen(book);
        }}
      />
    </>
  );
};

BookRail.displayName = "BookRail";

export { BookRail };
