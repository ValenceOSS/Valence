import { describe, expect, it } from "vitest";
import { describeLibraryEntries } from "@ValenceServer/files/describeLibraryEntries";
import type { EntryFacts } from "@ValenceServer/files/describeLibraryEntries";

const LIBRARY = { id: "lib", path: "/media/films", kind: "movies" } as const;

const FACTS: EntryFacts = {
  books: {},
  media: {
    "/media/films/Arrival/Arrival.mkv": {
      id: "arrival",
      rootId: "arrival",
      seriesId: null,
      title: "Arrival",
      seriesTitle: null,
      isMatched: true,
      isExtra: false,
    },
    "/media/films/Arrival/Arrival 4K.mkv": {
      id: "arrival-4k",
      rootId: "arrival",
      seriesId: null,
      title: "Arrival",
      seriesTitle: null,
      isMatched: true,
      isExtra: false,
    },
    "/media/films/Home Video.mkv": {
      id: "home",
      rootId: "home",
      seriesId: null,
      title: "Home Video",
      seriesTitle: null,
      isMatched: false,
      isExtra: false,
    },
    "/media/films/Show/S01E01.mkv": {
      id: "pilot",
      rootId: "pilot",
      seriesId: "show",
      title: "Pilot",
      seriesTitle: "Show",
      isMatched: true,
      isExtra: false,
    },
  },
  shows: { "/media/films/Show": { seriesId: "show", title: "Show" } },
  films: { "/media/films/Arrival": { rootId: "arrival", title: "Arrival" } },
  leftOut: [{ path: "/media/films/Junk", isFolder: true }],
  issues: {
    "/media/films/Broken.mkv": { code: "x", message: "No video stream", values: {} },
  },
};

/**
 * One listed entry.
 *
 * @param path - Where it is.
 * @param isFolder - Whether it is a folder.
 * @returns The entry.
 */
const at = (path: string, isFolder = false) => ({
  path,
  name: path.split("/").at(-1) ?? path,
  isFolder,
});

describe("describeLibraryEntries", () => {
  it("names the title a file or a programme’s folder belongs to, as Media opens it", () => {
    const described = describeLibraryEntries(
      [
        at("/media/films/Arrival/Arrival 4K.mkv"),
        at("/media/films/Show/S01E01.mkv"),
        at("/media/films/Show", true),
        at("/media/films/Arrival", true),
      ],
      LIBRARY,
      FACTS,
    );

    expect(described["/media/films/Arrival"]).toMatchObject({
      title: "Arrival",
      titleId: "arrival",
    });

    expect(described["/media/films/Arrival/Arrival 4K.mkv"]).toMatchObject({
      mediaId: "arrival-4k",
      title: "Arrival",
      titleId: "arrival",
      status: "inLibrary",
    });
    expect(described["/media/films/Show/S01E01.mkv"]).toMatchObject({
      title: "Show",
      titleId: "series lib show",
    });
    expect(described["/media/films/Show"]).toMatchObject({ title: "Show", status: null });
  });

  it("says why a video is not in the library", () => {
    const described = describeLibraryEntries(
      [
        at("/media/films/Home Video.mkv"),
        at("/media/films/Junk/Old.mkv"),
        at("/media/films/Arrival/Sample/arrival-sample.mkv"),
        at("/media/films/metadata/thing.mkv"),
        at("/media/films/Broken.mkv"),
        at("/media/films/New.mkv"),
      ],
      LIBRARY,
      FACTS,
    );

    expect(Object.values(described).map((one) => one.status)).toEqual([
      "unmatched",
      "leftOut",
      "sample",
      "skipped",
      "unreadable",
      "notReadYet",
    ]);
    expect(described["/media/films/Broken.mkv"]?.reason).toMatchObject({
      message: "No video stream",
    });
  });

  it("puts subtitles and pictures with their video, and says when the video is gone", () => {
    const described = describeLibraryEntries(
      [
        at("/media/films/Arrival/Arrival.mkv"),
        at("/media/films/Arrival/Arrival.en.srt"),
        at("/media/films/Arrival/Gone.en.srt"),
        at("/media/films/Arrival/notes.txt"),
      ],
      LIBRARY,
      FACTS,
    );

    expect(described["/media/films/Arrival/Arrival.en.srt"]).toMatchObject({
      status: "sidecar",
      belongsTo: "Arrival.mkv",
    });
    expect(described["/media/films/Arrival/Gone.en.srt"]?.status).toBe("orphaned");
    expect(described["/media/films/Arrival/notes.txt"]?.status).toBe("notAVideo");
  });

  it("says an EPUB a book library holds is in it, and says nothing of a file no book is made of", () => {
    const described = describeLibraryEntries(
      [
        at("/media/books/Author/Book (2018)/Book.epub"),
        at("/media/books/Author/Book (2018)/cover.jpg"),
        at("/media/books/Author/Other.epub"),
      ],
      { id: "books", path: "/media/books", kind: "books" },
      {
        ...FACTS,
        books: { "/media/books/Author/Book (2018)/Book.epub": { id: "b1", title: "Book" } },
      },
    );

    expect(described["/media/books/Author/Book (2018)/Book.epub"]).toMatchObject({
      bookId: "b1",
      title: "Book",
      status: "inLibrary",
    });
    expect(described["/media/books/Author/Book (2018)/cover.jpg"]?.status).toBeNull();
    expect(described["/media/books/Author/Other.epub"]?.status).toBe("notReadYet");
  });

  it("counts every part of an audiobook read from a folder as in the library", () => {
    const described = describeLibraryEntries(
      [
        at("/media/listening/Book/01.mp3"),
        at("/media/listening/Book/02.mp3"),
        at("/media/listening/Book", true),
      ],
      { id: "listening", path: "/media/listening", kind: "audiobooks" },
      {
        ...FACTS,
        books: {
          "/media/listening/Book": { id: "a1", title: "Book" },
          "/media/listening/Book/01.mp3": { id: "a1", title: "Book" },
          "/media/listening/Book/02.mp3": { id: "a1", title: "Book" },
        },
      },
    );

    expect(described["/media/listening/Book/02.mp3"]).toMatchObject({
      bookId: "a1",
      status: "inLibrary",
    });
    expect(described["/media/listening/Book"]).toMatchObject({ bookId: "a1", title: "Book" });
  });

  it("says why a track in a book’s folder is not part of the book, rather than calling it in the library", () => {
    const described = describeLibraryEntries(
      [at("/media/listening/Book/03.mp3")],
      { id: "listening", path: "/media/listening", kind: "audiobooks" },
      {
        ...FACTS,
        books: { "/media/listening/Book": { id: "a1", title: "Book" } },
        issues: {
          "/media/listening/Book/03.mp3": { code: "x", message: "No audio stream", values: {} },
        },
      },
    );

    expect(described["/media/listening/Book/03.mp3"]).toMatchObject({ status: "unreadable" });
  });

  it("counts a track in a disc folder as part of the audiobook above it", () => {
    const described = describeLibraryEntries(
      [at("/media/listening/Book/CD2/01.mp3")],
      { id: "listening", path: "/media/listening", kind: "audiobooks" },
      { ...FACTS, books: { "/media/listening/Book/CD2/01.mp3": { id: "a1", title: "Book" } } },
    );

    expect(described["/media/listening/Book/CD2/01.mp3"]).toMatchObject({
      bookId: "a1",
      status: "inLibrary",
    });
  });

  it("says a track a music library holds is in it, and one it has not read is not read yet", () => {
    const described = describeLibraryEntries(
      [
        at("/media/music/Album/01.flac"),
        at("/media/music/Album/02.flac"),
        at("/media/music/Album/cover.jpg"),
      ],
      { id: "music", path: "/media/music", kind: "music" },
      {
        ...FACTS,
        media: {
          "/media/music/Album/01.flac": {
            id: "t1",
            rootId: "t1",
            seriesId: null,
            title: "Opening",
            seriesTitle: null,
            isMatched: false,
            isExtra: false,
          },
        },
      },
    );

    expect(described["/media/music/Album/01.flac"]).toMatchObject({
      mediaId: "t1",
      status: "inLibrary",
    });
    expect(described["/media/music/Album/02.flac"]?.status).toBe("notReadYet");
    expect(described["/media/music/Album/cover.jpg"]?.status).toBeNull();
  });
});
