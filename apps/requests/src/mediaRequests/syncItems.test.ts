import { describe, expect, it } from "vitest";
import { aMediaRequest } from "@ValenceRequests/testing/aMediaRequest";
import { aRequestItem } from "@ValenceRequests/testing/aRequestItem";
import { syncItems } from "@ValenceRequests/mediaRequests/syncItems";

const SERIES = aMediaRequest({ kind: "series", title: "Severance", seasons: null });

const EPISODES = [
  { season: 0, episode: 1, title: "Behind the scenes", airDate: "2022-01-01" },
  { season: 1, episode: 1, title: "Good News About Hell", airDate: "2022-02-18" },
  { season: 1, episode: 2, title: "Half Loop", airDate: "2022-02-18" },
  { season: 2, episode: 1, title: "Hello, Ms. Cobel", airDate: null },
];

const NOTHING = { episodes: [], albums: [] };

const ALBUMS = [
  {
    id: "1",
    title: "The Piper at the Gates of Dawn",
    type: "album" as const,
    firstReleased: "1967-08-04",
  },
  { id: "2", title: "Pulse", type: "live" as const, firstReleased: "1995-05-29" },
  { id: "3", title: "Arnold Layne", type: "single" as const, firstReleased: "1967-03-10" },
  { id: "4", title: "The Final Cut", type: "album" as const, firstReleased: null },
  { id: "5", title: "An Interview", type: null, firstReleased: null },
];

const ARTIST = aMediaRequest({
  kind: "artist",
  tmdbId: null,
  musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
  title: "Pink Floyd",
  artistName: "Pink Floyd",
  releaseTypes: ["album", "live"],
});

describe("syncItems", () => {
  it("waits for a film until its release", () => {
    expect(syncItems(aMediaRequest(), NOTHING, []).add).toEqual([
      {
        musicBrainzId: null,
        season: null,
        episode: null,
        versionProfileId: null,
        title: "Dune",
        airDate: "2021-12-03",
        state: "waiting",
      },
    ]);
  });

  it("counts a film the library already holds as there, but still waits for its other versions", () => {
    const uhd = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
    const synced = syncItems(
      { ...aMediaRequest(), mediaId: "dune-in-the-library", versions: [uhd] },
      NOTHING,
      [],
    );

    expect(synced.add.map((item) => [item.versionProfileId, item.state])).toEqual([
      [null, "available"],
      [uhd, "waiting"],
    ]);
  });

  it("waits for each further version of a film kept at its own profile", () => {
    const uhd = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
    const synced = syncItems({ ...aMediaRequest(), versions: [uhd] }, NOTHING, [aRequestItem()]);

    expect(synced.add.map((item) => item.versionProfileId)).toEqual([uhd]);
    expect(synced.remove).toEqual([]);
  });

  it("waits for every regular episode where no seasons were named", () => {
    expect(
      syncItems(SERIES, { episodes: EPISODES, albums: [] }, []).add.map((item) => item.title),
    ).toEqual(["Good News About Hell", "Half Loop", "Hello, Ms. Cobel"]);
  });

  it("waits for the seasons named, specials included", () => {
    expect(
      syncItems({ ...SERIES, seasons: [0, 2] }, { episodes: EPISODES, albums: [] }, []).add.map(
        (item) => item.title,
      ),
    ).toEqual(["Behind the scenes", "Hello, Ms. Cobel"]);
  });

  it("waits for seasons after the last there was where it follows new ones, but not Specials", () => {
    const following = { ...SERIES, seasons: [1], followsNewSeasons: true, followsAfter: 1 };

    expect(
      syncItems(following, { episodes: EPISODES, albums: [] }, []).add.map((item) => item.title),
    ).toEqual(["Good News About Hell", "Half Loop", "Hello, Ms. Cobel"]);
    expect(
      syncItems(
        { ...following, followsNewSeasons: false },
        { episodes: EPISODES, albums: [] },
        [],
      ).add.map((item) => item.title),
    ).toEqual(["Good News About Hell", "Half Loop"]);
  });

  it("changes what the catalogue renamed or re-dated, and adds only what is new", () => {
    const kept = aRequestItem({ season: 1, episode: 1, title: "Pilot", airDate: "2022-02-18" });
    const changes = syncItems(SERIES, { episodes: EPISODES, albums: [] }, [kept]);

    expect(changes.change).toEqual([
      { id: kept.id, changes: { title: "Good News About Hell", airDate: "2022-02-18" } },
    ]);
    expect(changes.add).toHaveLength(2);
  });

  it("lets go of what is no longer asked for, unless it is coming or here", () => {
    const wanted = aRequestItem({ id: "wanted", season: 2, episode: 1, state: "wanted" });
    const coming = aRequestItem({ id: "coming", season: 2, episode: 2, state: "downloading" });

    expect(
      syncItems({ ...SERIES, seasons: [1] }, { episodes: EPISODES, albums: [] }, [wanted, coming])
        .remove,
    ).toEqual(["wanted"]);
  });

  it("adds the episodes the library already holds as there, so nothing searches for them", () => {
    const { add } = syncItems(SERIES, { episodes: EPISODES, albums: [] }, [], "digital", [
      { season: 1, episode: 1 },
    ]);

    expect(add.map((item) => [item.season, item.episode, item.state])).toEqual([
      [1, 1, "available"],
      [1, 2, "waiting"],
      [2, 1, "waiting"],
    ]);
  });

  it("marks there what was still waited for once the library holds it, unless it is coming", () => {
    const waiting = aRequestItem({ id: "waiting", season: 1, episode: 1, state: "waiting" });
    const failed = aRequestItem({ id: "failed", season: 1, episode: 2, state: "failed" });
    const coming = aRequestItem({ id: "coming", season: 2, episode: 1, state: "downloading" });

    expect(
      syncItems(SERIES, { episodes: EPISODES, albums: [] }, [waiting, failed, coming], "digital", [
        { season: 1, episode: 1 },
        { season: 1, episode: 2 },
        { season: 2, episode: 1 },
      ]).arrive,
    ).toEqual(["waiting", "failed"]);
  });

  it("marks nothing there that is no longer asked for", () => {
    const wanted = aRequestItem({ id: "wanted", season: 2, episode: 1, state: "wanted" });

    expect(
      syncItems(
        { ...SERIES, seasons: [1] },
        { episodes: EPISODES, albums: [] },
        [wanted],
        "digital",
        [{ season: 2, episode: 1 }],
      ),
    ).toMatchObject({ arrive: [], remove: ["wanted"] });
  });

  it("leaves out an artist’s single whose every track is on one of their albums", () => {
    const albums = [
      { id: "a", title: "An Album", type: "album" as const, firstReleased: null, trackCount: 12 },
      {
        id: "s",
        title: "A Single",
        type: "single" as const,
        firstReleased: null,
        isOnAnAlbum: true,
      },
      { id: "t", title: "Another Single", type: "single" as const, firstReleased: null },
    ];

    expect(
      syncItems(
        { ...ARTIST, releaseTypes: ["album", "single"] },
        { episodes: [], albums },
        [],
      ).add.map((one) => [one.musicBrainzId, one.trackCount]),
    ).toEqual([
      ["a", 12],
      ["t", null],
    ]);
  });

  it("marks an album the library holds there, or a rung to climb from where lossless is wanted", () => {
    const albums = [
      { id: "a", title: "Lossless", type: "album" as const, firstReleased: null },
      { id: "b", title: "Lossy", type: "album" as const, firstReleased: null },
    ];
    const held = [
      { id: "a", quality: "flac" as const },
      { id: "b", quality: "mp3-320" as const },
    ];
    const states = (upgradesToLossless: boolean) =>
      syncItems(
        { ...ARTIST, upgradesToLossless },
        { episodes: [], albums },
        [],
        "digital",
        [],
        held,
      ).add.map((one) => [one.musicBrainzId, one.state, one.heldQuality]);

    expect(states(false)).toEqual([
      ["a", "available", null],
      ["b", "available", null],
    ]);
    expect(states(true)).toEqual([
      ["a", "available", null],
      ["b", "waiting", "mp3-320"],
    ]);
  });

  it("wants again an album the library holds lossy once lossless is wanted, and lets it be once not", () => {
    const albums = [{ id: "b", title: "Lossy", type: "album" as const, firstReleased: null }];
    const held = [{ id: "b", quality: "mp3" as const }];
    const here = aRequestItem({
      id: "here",
      musicBrainzId: "b",
      title: "Lossy",
      airDate: null,
      state: "available",
    });
    const climbing = aRequestItem({
      id: "climbing",
      musicBrainzId: "b",
      title: "Lossy",
      airDate: null,
      state: "wanted",
      heldQuality: "mp3",
    });

    expect(
      syncItems(
        { ...ARTIST, upgradesToLossless: true },
        { episodes: [], albums },
        [here],
        "digital",
        [],
        held,
      ).change,
    ).toEqual([{ id: "here", changes: { heldQuality: "mp3", state: "wanted" } }]);
    expect(
      syncItems(
        { ...ARTIST, upgradesToLossless: false },
        { episodes: [], albums },
        [climbing],
        "digital",
        [],
        held,
      ).arrive,
    ).toEqual(["climbing"]);
  });

  it("waits for an artist’s albums of the kinds asked for, by their MusicBrainz ids", () => {
    expect(syncItems(ARTIST, { episodes: [], albums: ALBUMS }, []).add).toEqual([
      {
        musicBrainzId: "1",
        season: null,
        episode: null,
        title: "The Piper at the Gates of Dawn",
        airDate: "1967-08-04",
        trackCount: null,
        heldQuality: null,
        state: "waiting",
      },
      {
        musicBrainzId: "2",
        season: null,
        episode: null,
        title: "Pulse",
        airDate: "1995-05-29",
        trackCount: null,
        heldQuality: null,
        state: "waiting",
      },
      {
        musicBrainzId: "4",
        season: null,
        episode: null,
        title: "The Final Cut",
        airDate: null,
        trackCount: null,
        heldQuality: null,
        state: "waiting",
      },
    ]);
  });

  it("waits for an artist’s albums alone where no kinds were named", () => {
    expect(
      syncItems({ ...ARTIST, releaseTypes: null }, { episodes: [], albums: ALBUMS }, []).add.map(
        (item) => item.title,
      ),
    ).toEqual(["The Piper at the Gates of Dawn", "The Final Cut"]);
  });

  it("waits for the one album asked for, and adds nothing it has already", () => {
    const album = { ...ARTIST, kind: "album" as const, musicBrainzId: "2", releaseTypes: null };
    const kept = aRequestItem({ musicBrainzId: "2", title: "Pulse", airDate: "1995-05-29" });

    expect(
      syncItems(album, { episodes: [], albums: ALBUMS }, []).add.map((item) => item.title),
    ).toEqual(["Pulse"]);
    expect(syncItems(album, { episodes: [], albums: ALBUMS }, [kept])).toEqual({
      add: [],
      change: [],
      remove: [],
      arrive: [],
    });
  });

  it("waits for the one song asked for, as there once the library holds it", () => {
    const song = {
      ...ARTIST,
      kind: "song" as const,
      title: "Hey You",
      musicBrainzId: "recording",
      releaseTypes: null,
    };
    const wall = [
      { id: "1", title: "The Wall", type: "album" as const, firstReleased: "1979-11-30" },
    ];

    expect(syncItems(song, { episodes: [], albums: wall }, []).add).toEqual([
      expect.objectContaining({
        musicBrainzId: "recording",
        title: "Hey You",
        airDate: "1979-11-30",
        trackCount: 1,
        state: "waiting",
      }),
    ]);
    expect(
      syncItems(
        song,
        { episodes: [], albums: wall },
        [],
        "digital",
        [],
        [{ id: "recording", quality: "flac" }],
      ).add.map((item) => item.state),
    ).toEqual(["available"]);
  });

  it("waits for an audiobook once in each narration chosen, and once where none is", () => {
    const book = aMediaRequest({
      kind: "book",
      title: "A Book",
      tmdbId: null,
      bookFormats: ["audiobook"],
    });

    expect(
      syncItems({ ...book, narrationsWanted: ["A", "B"] }, NOTHING, []).add.map(
        (item) => item.narration,
      ),
    ).toEqual(["A", "B"]);
    expect(syncItems(book, NOTHING, []).add.map((item) => item.narration)).toEqual([null]);
  });

  it("waits for a book once in each format asked for, an ebook where none is said", () => {
    const book = aMediaRequest({ kind: "book", title: "Project Hail Mary", tmdbId: null });

    expect(syncItems(book, NOTHING, []).add.map((item) => item.format)).toEqual(["ebook"]);
    expect(
      syncItems({ ...book, bookFormats: ["ebook", "audiobook"] }, NOTHING, [
        aRequestItem({ format: "ebook", airDate: null, title: "Project Hail Mary" }),
      ]).add.map((item) => item.format),
    ).toEqual(["audiobook"]);
  });
});
