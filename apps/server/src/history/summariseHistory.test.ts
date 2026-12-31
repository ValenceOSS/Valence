import { describe, expect, it, vi } from "vitest";
import { asTheServer } from "@ValenceServer/visibility/asTheServer";
import { createMemoryHistoryService } from "@ValenceServer/history/createMemoryHistoryService";
import { summariseHistory } from "@ValenceServer/history/summariseHistory";

const NOTHING_HEARD = { secondsListened: 0, plays: 0 };

const NOTHING_READ = {
  booksFinished: 0,
  booksStarted: 0,
  audiobooksFinished: 0,
  secondsListened: 0,
};

describe("summariseHistory", () => {
  it("answers noughts for music and books on a server without them", async () => {
    const history = createMemoryHistoryService();

    await history.record("pat", "film", { at: new Date(), secondsWatched: 600, isFinished: true });

    expect(await summariseHistory({ history }, asTheServer, "pat", null)).toEqual({
      watching: {
        secondsWatched: 600,
        filmsFinished: 1,
        episodesFinished: 0,
        showsWatched: 0,
      },
      music: NOTHING_HEARD,
      books: NOTHING_READ,
    });
  });

  it("reads the music played since the start of the range, or since ever for all time", async () => {
    const countsSince = vi.fn().mockResolvedValue([]);
    const plays = { record: vi.fn(), countsSince };
    const since = new Date("2026-12-01T00:00:00.000Z");

    await summariseHistory(
      { history: createMemoryHistoryService(), plays },
      asTheServer,
      "pat",
      since,
    );
    await summariseHistory(
      { history: createMemoryHistoryService(), plays },
      asTheServer,
      "pat",
      null,
    );

    expect(countsSince).toHaveBeenNthCalledWith(1, "pat", since.getTime());
    expect(countsSince).toHaveBeenNthCalledWith(2, "pat", 0);
  });
});
