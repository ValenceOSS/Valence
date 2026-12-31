import type { HistorySummary } from "@ValenceContracts/schemas/HistorySummary";
import type { BookService } from "@ValenceServer/books/createDatabaseBookService";
import type { MusicService } from "@ValenceServer/music/MusicService";
import type { MusicPlays } from "@ValenceServer/music/mixes/MusicPlays";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { HistoryService } from "@ValenceServer/history/HistoryService";
import { summariseMusic } from "@ValenceServer/history/summariseMusic";
import { summariseBooks } from "@ValenceServer/history/summariseBooks";

const EVERY_BOOK = 100_000;

/**
 * Sums up everything a profile has watched, heard and read since a moment, or over all time: its
 * films, series and anime together, its music, and its books with its audiobooks. A server
 * without music or books answers noughts for them, which the profile page leaves out along with
 * any kind of library the server does not have.
 *
 * @param sources - Where each kind of history is kept.
 * @param viewer - Who is asking, which decides what may be counted.
 * @param profileId - Whose history it is.
 * @param since - The earliest moment counted, or null for all time.
 * @returns The summary.
 */
const summariseHistory = async (
  sources: {
    history: HistoryService;
    plays?: MusicPlays | undefined;
    music?: MusicService | undefined;
    books?: BookService | undefined;
  },
  viewer: Viewer,
  profileId: string,
  since: Date | null,
): Promise<HistorySummary> => {
  const { history, plays, music, books } = sources;

  const counts =
    plays === undefined ? [] : await plays.countsSince(profileId, since?.getTime() ?? 0);
  const tracks =
    music === undefined || counts.length === 0
      ? []
      : await music.listTracks(
          viewer,
          counts.map((count) => count.trackId),
        );

  return {
    watching: await history.summarise(viewer, profileId, since),
    music: summariseMusic(counts, tracks),
    books: summariseBooks(
      books === undefined ? [] : await books.listReading(viewer, profileId, EVERY_BOOK),
      books === undefined ? [] : await books.listListening(viewer, profileId, EVERY_BOOK),
      since,
    ),
  };
};

export { summariseHistory };
