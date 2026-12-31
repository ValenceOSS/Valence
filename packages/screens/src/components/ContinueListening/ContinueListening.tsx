import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { BookRow } from "@ValenceScreens/components/BookRow/BookRow";
import { stillListening } from "@ValenceClient/books/stillListening";
import type { ContinueListeningProps } from "@ValenceScreens/components/ContinueListening/ContinueListening.types";
import { t } from "@ValenceI18n/t";

/**
 * The audiobooks somebody is partway through, most recently heard first, each saying the chapter
 * they are on and how long is left — the listening counterpart of "continue reading". Nothing is
 * drawn until there is something to carry on with. A book the profile finished, put aside or took
 * out of the row stays out of it.
 *
 * @param onOpen - Told which book was chosen.
 */
const ContinueListening = ({ onOpen }: ContinueListeningProps) => {
  const standings = useQuery(bookQueries.standings());
  const setAside = useMemo(
    () => new Set((standings.data ?? []).map((standing) => standing.bookId)),
    [standings.data],
  );
  const asked = useQuery(bookQueries.listening());
  const unfinished = useMemo(
    () => stillListening(asked.data ?? []).filter(({ book }) => !setAside.has(book.id)),
    [asked.data, setAside],
  );
  const progress = useMemo(
    () => new Map(unfinished.map(({ book, fraction, detail }) => [book.id, { fraction, detail }])),
    [unfinished],
  );

  if (unfinished.length === 0) {
    return null;
  }

  return (
    <BookRow
      title={t("common.continueListening")}
      books={unfinished.map(({ book }) => book)}
      progress={progress}
      onOpen={onOpen}
      isHeard
    />
  );
};

ContinueListening.displayName = "ContinueListening";

export { ContinueListening };
