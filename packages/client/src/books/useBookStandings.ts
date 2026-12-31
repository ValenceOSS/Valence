import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { saveListeningProgress } from "@ValenceClient/books/fetchListening";
import { saveReadingProgress } from "@ValenceClient/books/fetchBooks";
import type { BookStanding, BookStandingStatus } from "@ValenceContracts/schemas/BookStanding";
import { saveBookStanding } from "@ValenceClient/books/saveBookStanding";

type Leaving = { status: BookStandingStatus; note?: string | null };

/**
 * Where the watching profile has left its books, by book, and a way to leave one somewhere else or
 * take it back up. A book marked finished has its place marked finished too, so it leaves the rows
 * of what is partway through everywhere; one put aside keeps its place, noting how far in it was.
 *
 * @returns The standings by book, and a way to change one, telling whether it was kept.
 */
const useBookStandings = () => {
  const cache = useQueryClient();
  const asked = useQuery(bookQueries.standings());
  const listening = useQuery(bookQueries.listening());
  const reading = useQuery(bookQueries.reading());
  const byBook: ReadonlyMap<string, BookStanding> = useMemo(
    () => new Map((asked.data ?? []).map((standing) => [standing.bookId, standing] as const)),
    [asked.data],
  );

  const leave = useCallback(
    async (bookId: string, leaving: Leaving | null): Promise<boolean> => {
      const heard = (listening.data ?? []).find((one) => one.book.id === bookId);
      const read = (reading.data ?? []).find((one) => one.book.id === bookId);
      const droppedAt =
        heard !== undefined && heard.durationSeconds > 0
          ? Math.min(1, heard.heardSeconds / heard.durationSeconds)
          : (read?.fraction ?? null);
      const isKept = await saveBookStanding(
        bookId,
        leaving === null
          ? null
          : {
              status: leaving.status,
              note: leaving.note ?? null,
              droppedAt: leaving.status === "paused" ? droppedAt : null,
            },
      );

      if (isKept && leaving?.status === "finished") {
        await Promise.all([
          heard === undefined
            ? Promise.resolve(true)
            : saveListeningProgress(bookId, {
                chapterId: heard.chapterId,
                positionSeconds: heard.positionSeconds,
                isFinished: true,
              }),
          read === undefined
            ? Promise.resolve(true)
            : saveReadingProgress(bookId, read.chapterId, { fraction: 1 }, true),
        ]);
      }

      await Promise.all([
        cache.invalidateQueries({ queryKey: bookQueries.standings().queryKey }),
        cache.invalidateQueries({ queryKey: bookQueries.listening().queryKey }),
        cache.invalidateQueries({ queryKey: bookQueries.reading().queryKey }),
      ]);

      return isKept;
    },
    [cache, listening.data, reading.data],
  );

  return { standings: byBook, leave };
};

export { useBookStandings };
