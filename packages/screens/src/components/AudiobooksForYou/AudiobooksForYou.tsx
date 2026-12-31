import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { isToHear } from "@ValenceClient/books/isToHear";
import { stillListening } from "@ValenceClient/books/stillListening";
import { useEveryBook } from "@ValenceClient/books/useEveryBook";
import { BookRow } from "@ValenceScreens/components/BookRow/BookRow";
import { t } from "@ValenceI18n/t";
import type { AudiobooksForYouProps } from "@ValenceScreens/components/AudiobooksForYou/AudiobooksForYou.types";

const ROW_LENGTH = 20;

/**
 * The audiobooks on the server somebody has not started yet, newest first, as a row to pick the next
 * one to listen to from. Nothing is drawn where there are none.
 *
 * @param onOpen - Told which audiobook was chosen.
 */
const AudiobooksForYou = ({ onOpen }: AudiobooksForYouProps) => {
  const every = useEveryBook();
  const listening = useQuery(bookQueries.listening());
  const books = useMemo(() => {
    const started = new Set(stillListening(listening.data ?? []).map(({ book }) => book.id));

    return every.books
      .filter((book) => isToHear(book) && !started.has(book.id))
      .toSorted((one, other) => other.addedAt.localeCompare(one.addedAt))
      .slice(0, ROW_LENGTH);
  }, [every.books, listening.data]);

  return books.length === 0 ? null : (
    <BookRow
      title={t("screens.audiobooksForYou.audiobooksForYou")}
      books={books}
      onOpen={onOpen}
      isHeard
    />
  );
};

AudiobooksForYou.displayName = "AudiobooksForYou";

export { AudiobooksForYou };
