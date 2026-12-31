import { describe, expect, it } from "vitest";
import type { HistorySummary } from "@ValenceContracts/schemas/HistorySummary";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import { statisticsOf } from "@ValenceClient/history/statisticsOf";

const NOTHING: HistorySummary = {
  watching: { secondsWatched: 0, filmsFinished: 0, episodesFinished: 0, showsWatched: 0 },
  music: { secondsListened: 0, plays: 0 },
  books: { booksFinished: 0, booksStarted: 0, audiobooksFinished: 0, secondsListened: 0 },
};

const EVERYTHING: HistorySummary = {
  watching: { secondsWatched: 4800, filmsFinished: 2, episodesFinished: 1, showsWatched: 0 },
  music: { secondsListened: 2700, plays: 12 },
  books: { booksFinished: 1, booksStarted: 3, audiobooksFinished: 2, secondsListened: 7200 },
};

const kinds = (...each: LibraryKind[]): ReadonlySet<LibraryKind> => new Set(each);

describe("statisticsOf", () => {
  it("gives a row for each kind, in order, with its counts and its time", () => {
    expect(statisticsOf(EVERYTHING, kinds("music", "movies", "audiobooks", "books"))).toEqual([
      {
        id: "watching",
        title: "Films and shows",
        line: "2 films · 1 episode",
        time: "1 h 20 min",
      },
      { id: "music", title: "Music", line: "12 plays", time: "45 min" },
      {
        id: "books",
        title: "Books",
        line: "1 book read · 3 on the go · 2 audiobooks finished",
        time: "2 h",
      },
    ]);
  });

  it("leaves out a kind the server has no library of", () => {
    expect(statisticsOf(EVERYTHING, kinds("shows")).map((row) => row.id)).toEqual(["watching"]);
  });

  it("leaves out a kind with nothing in the figures", () => {
    expect(statisticsOf(NOTHING, kinds("movies", "music", "books", "audiobooks"))).toEqual([]);
  });

  it("counts only books where the server has no audiobooks, with no time", () => {
    expect(statisticsOf(EVERYTHING, kinds("books"))).toEqual([
      { id: "books", title: "Books", line: "1 book read · 3 on the go", time: null },
    ]);
  });

  it("counts only audiobooks where the server has no books", () => {
    expect(statisticsOf(EVERYTHING, kinds("audiobooks"))).toEqual([
      { id: "books", title: "Books", line: "2 audiobooks finished", time: "2 h" },
    ]);
  });

  it("gives no time for music heard for no time at all", () => {
    expect(
      statisticsOf({ ...NOTHING, music: { secondsListened: 0, plays: 3 } }, kinds("music")),
    ).toEqual([{ id: "music", title: "Music", line: "3 plays", time: null }]);
  });

  it("counts what was watched even where its time rounds to nothing", () => {
    expect(
      statisticsOf(
        {
          ...NOTHING,
          watching: { secondsWatched: 0, filmsFinished: 0, episodesFinished: 0, showsWatched: 2 },
        },
        kinds("movies"),
      ),
    ).toEqual([{ id: "watching", title: "Films and shows", line: "2 shows", time: null }]);
  });
});
