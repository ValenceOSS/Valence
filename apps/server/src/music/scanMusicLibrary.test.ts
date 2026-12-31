import { describe, expect, it, vi } from "vitest";
import { scanMusicLibrary } from "@ValenceServer/music/scanMusicLibrary";
import type {
  AlbumRow,
  MusicArtwork,
  MusicFileSystem,
  MusicStore,
  ScannedFile,
  StoredTrack,
  TrackRow,
} from "@ValenceServer/music/scanMusicLibrary";
import type { TrackTags } from "@ValenceServer/music/TrackTags";

const ALBUM = "/music/Sleep Token - Even In Arcadia";

const tagsFor = (overrides: Partial<TrackTags> = {}): TrackTags => ({
  title: "Look To Windward",
  artists: ["Sleep Token"],
  albumArtists: ["Sleep Token"],
  album: "Even In Arcadia",
  year: 2025,
  genres: ["Rock"],
  discNumber: null,
  trackNumber: 1,
  isCompilation: false,
  durationSeconds: 466,
  codec: "flac",
  container: "flac",
  isLossless: true,
  isExplicit: false,
  bitDepth: 24,
  sampleRate: 44_100,
  bitrateKbps: 1492,
  lyrics: null,
  picture: null,
  albumMusicbrainzId: null,
  releaseGroupMusicbrainzId: null,
  albumArtistMusicbrainzIds: [],
  artistMusicbrainzIds: [],
  loudness: null,
  ...overrides,
});

const fileAt = (path: string, sizeBytes = 100, modifiedAtMs = 1): ScannedFile => ({
  path,
  sizeBytes,
  modifiedAtMs,
});

/**
 * A store that keeps what it is given in memory, so a scan can be read back.
 */
const storedAt = (path: string, lyricsModifiedAtMs: number | null = null): StoredTrack => ({
  ...fileAt(path),
  lyricsModifiedAtMs,
});

const memoryStore = (stored: StoredTrack[] = []) => {
  const artists = new Map<string, { id: string; name: string; hasImage: boolean }>();
  const albums = new Map<string, AlbumRow & { id: string; hasArtwork: boolean }>();
  const tracks: TrackRow[] = [];

  const store = {
    listStored: vi.fn(() => Promise.resolve(stored)),
    keepArtist: vi.fn((_libraryId: string, name: string) => {
      const known = artists.get(name.toLowerCase());

      if (known !== undefined) {
        return Promise.resolve({ id: known.id, hasImage: known.hasImage });
      }

      const id = `artist-${(artists.size + 1).toString()}`;

      artists.set(name.toLowerCase(), { id, name, hasImage: false });

      return Promise.resolve({ id, hasImage: false });
    }),
    keepAlbum: vi.fn((row: AlbumRow) => {
      const key = `${row.artistId}/${row.title}`;
      const known = albums.get(key);

      if (known !== undefined) {
        return Promise.resolve({ id: known.id, hasArtwork: known.hasArtwork, isCorrected: false });
      }

      const id = `album-${(albums.size + 1).toString()}`;

      albums.set(key, { ...row, id, hasArtwork: false });

      return Promise.resolve({ id, hasArtwork: false, isCorrected: false });
    }),
    keepTrack: vi.fn((row: TrackRow) => {
      tracks.push(row);

      return Promise.resolve();
    }),
    setAlbumArtwork: vi.fn(() => Promise.resolve()),
    setArtistImage: vi.fn(() => Promise.resolve()),
    removeByPaths: vi.fn((_libraryId: string, paths: string[]) => Promise.resolve(paths.length)),
    prune: vi.fn(() => Promise.resolve()),
    markScanned: vi.fn(() => Promise.resolve()),
  } satisfies MusicStore;

  return { store, artists, albums, tracks };
};

const filesWith = (
  found: ScannedFile[],
  tags: Record<string, TrackTags | null>,
  extras: Partial<MusicFileSystem> = {},
  unreadable: string[] = [],
): MusicFileSystem => ({
  listFiles: () => Promise.resolve({ files: found, unreadable }),
  readTags: (path) => Promise.resolve(tags[path] ?? null),
  readSidecarLyrics: () => Promise.resolve(null),
  findFolderArt: () => Promise.resolve(null),
  findArtistImage: () => Promise.resolve(null),
  ...extras,
});

const keptArtwork = (): MusicArtwork & { keep: ReturnType<typeof vi.fn> } => ({
  keep: vi.fn((kind: "album" | "artist" | "banner", id: string) =>
    Promise.resolve(`/cache/${kind}-${id}.webp`),
  ),
  isKept: vi.fn(() => Promise.resolve(true)),
});

describe("scanMusicLibrary", () => {
  it("files every track under its album and its artist", async () => {
    const { store, albums, artists, tracks } = memoryStore();
    const one = `${ALBUM}/01. Look To Windward.flac`;
    const two = `${ALBUM}/02. Emergence.flac`;

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(one), fileAt(two)], {
        [one]: tagsFor(),
        [two]: tagsFor({ title: "Emergence", trackNumber: 2 }),
      }),
    });

    expect(result).toEqual({
      added: 2,
      updated: 0,
      removed: 0,
      failed: 0,
      missing: 0,
      returned: 0,
    });
    expect(albums.size).toBe(1);
    expect(artists.size).toBe(1);
    expect(tracks.map((track) => [track.title, track.trackNumber])).toEqual([
      ["Look To Windward", 1],
      ["Emergence", 2],
    ]);
  });

  it("keeps how loud the tags say each track is", async () => {
    const { store, tracks } = memoryStore();
    const track = `${ALBUM}/01.flac`;
    const loudness = { trackGainDb: -7, trackPeak: 0.98, albumGainDb: null, albumPeak: null };

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], { [track]: tagsFor({ loudness }) }),
    });

    expect(tracks[0]?.loudness).toEqual(loudness);
  });

  it("reads only audio, leaving the pictures and notes beside it alone", async () => {
    const { store, tracks } = memoryStore();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track), fileAt(`${ALBUM}/cover.jpg`), fileAt(`${ALBUM}/INFO.nfo`)], {
        [track]: tagsFor(),
      }),
    });

    expect(tracks).toHaveLength(1);
  });

  it("links a guest to the track they are on, while the album stays with its artist", async () => {
    const { store, artists, tracks } = memoryStore();
    const track = `${ALBUM}/05.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({ artists: ["Sleep Token", "Guest"] }),
      }),
    });

    expect([...artists.values()].map((artist) => artist.name)).toEqual(["Sleep Token", "Guest"]);
    expect(tracks[0]?.artistIds).toEqual(["artist-1", "artist-2"]);
  });

  it("reads an ampersand as between two artists where the library says so", async () => {
    const { store, artists, tracks } = memoryStore();
    const track = `${ALBUM}/06.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      splitsArtistsOn: "ampersands",
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({
          artists: ["Artist A & Artist B"],
          albumArtists: ["Artist A & Artist B"],
        }),
      }),
    });

    expect([...artists.values()].map((artist) => artist.name)).toEqual(["Artist A", "Artist B"]);
    expect(tracks[0]?.artistIds).toEqual(["artist-1", "artist-2"]);
  });

  it("keeps an act with an ampersand in its name whole unless the library says otherwise", async () => {
    const { store, artists } = memoryStore();
    const track = `${ALBUM}/07.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({
          artists: ["Artist A & Artist B"],
          albumArtists: ["Artist A & Artist B"],
        }),
      }),
    });

    expect([...artists.values()].map((artist) => artist.name)).toEqual(["Artist A & Artist B"]);
  });

  it("files a collaboration under the artist whose folder it is in, crediting both", async () => {
    const { store, albums, artists, tracks } = memoryStore();
    const track = "/music/One/Together (2020)/01.flac";

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({ albumArtists: ["One & Another"], artists: ["One & Another"] }),
      }),
    });

    expect(artists.get("one")?.id).toBe([...albums.values()][0]?.artistId);
    expect([...artists.values()].map((artist) => artist.name)).toEqual(["One", "Another"]);
    expect(tracks[0]?.artistIds).toHaveLength(2);
  });

  it("files a compilation under various artists", async () => {
    const { store, albums, artists } = memoryStore();
    const track = "/music/Now 99/01.mp3";

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({ isCompilation: true, albumArtists: [], artists: ["Someone"] }),
      }),
    });

    const album = [...albums.values()][0];

    expect(artists.get("various artists")?.id).toBe(album?.artistId);
  });

  it("files every spelling of various artists under one, as a compilation", async () => {
    const { store, albums, artists } = memoryStore();
    const spellings = ["VA", "Various", "V.A.", "<Various Artists>"];
    const paths = spellings.map((_, at) => `/music/Mix ${at.toString()}/01.mp3`);

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith(
        paths.map((path) => fileAt(path)),
        Object.fromEntries(
          paths.map((path, at) => [
            path,
            tagsFor({
              album: `Mix ${at.toString()}`,
              albumArtists: [spellings[at] ?? ""],
              artists: ["Someone"],
            }),
          ]),
        ),
      ),
    });

    expect([...artists.values()].map((artist) => artist.name)).toEqual([
      "Various Artists",
      "Someone",
    ]);
    expect([...albums.values()].every((album) => album.isCompilation)).toBe(true);
    expect(new Set([...albums.values()].map((album) => album.artistId)).size).toBe(1);
  });

  it("files an album credited under MusicBrainz’s id for many artists as a compilation", async () => {
    const { store, albums, artists } = memoryStore();
    const track = "/music/Sampler/01.mp3";

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({
          albumArtists: ["Verschiedene Interpreten"],
          albumArtistMusicbrainzIds: ["89ad4ac3-39f7-470e-963a-56509c546377"],
          artists: ["Someone"],
        }),
      }),
    });

    expect(artists.get("various artists")?.id).toBe([...albums.values()][0]?.artistId);
    expect([...albums.values()][0]?.isCompilation).toBe(true);
  });

  it("keeps each artist with the MusicBrainz id tagged for them", async () => {
    const { store } = memoryStore();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({
          albumArtists: ["Sleep Token"],
          albumArtistMusicbrainzIds: ["sleep-token"],
          artists: ["Sleep Token", "Guest"],
          artistMusicbrainzIds: ["sleep-token", "guest"],
        }),
      }),
    });

    expect(store.keepArtist.mock.calls).toEqual([
      ["lib", "Sleep Token", "sleep-token"],
      ["lib", "Guest", "guest"],
    ]);
  });

  it("asks after each spelling an id is tagged with, so a clean one can put a misread one right", async () => {
    const { store } = memoryStore();
    const misread = "/music/A/01.flac";
    const clean = "/music/B/01.flac";

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(misread), fileAt(clean)], {
        [misread]: tagsFor({
          album: "A",
          albumArtists: ["Beyonc\uFFFD"],
          albumArtistMusicbrainzIds: ["beyonce-id"],
          artists: ["Beyonc\uFFFD"],
          artistMusicbrainzIds: ["beyonce-id"],
        }),
        [clean]: tagsFor({
          album: "B",
          albumArtists: ["Beyoncé"],
          albumArtistMusicbrainzIds: ["beyonce-id"],
          artists: ["Beyoncé"],
          artistMusicbrainzIds: ["beyonce-id"],
        }),
      }),
    });

    expect(store.keepArtist.mock.calls).toEqual([
      ["lib", "Beyonc\uFFFD", "beyonce-id"],
      ["lib", "Beyoncé", "beyonce-id"],
    ]);
  });

  it("gives a joint credit none of the ids of the artists it names", async () => {
    const { store } = memoryStore();
    const track = "/music/Duets/Together/01.flac";

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({
          albumArtists: ["One & Another"],
          albumArtistMusicbrainzIds: ["one", "another"],
          artists: ["One", "Another"],
          artistMusicbrainzIds: ["one", "another"],
        }),
      }),
    });

    expect(store.keepArtist.mock.calls).toEqual([
      ["lib", "One & Another", null],
      ["lib", "One", "one"],
      ["lib", "Another", "another"],
    ]);
  });

  it("gives the artist a collaboration is filed under their own id, not the first one tagged", async () => {
    const { store } = memoryStore();
    const track = "/music/Another/Together/01.flac";

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({
          albumArtists: ["One & Another"],
          albumArtistMusicbrainzIds: ["one", "another"],
          artists: ["One & Another"],
        }),
      }),
    });

    expect(store.keepArtist.mock.calls[0]).toEqual(["lib", "Another", "another"]);
  });

  it("does not take the track artist’s id for an album artist tagged without one", async () => {
    const { store } = memoryStore();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {
        [track]: tagsFor({
          albumArtists: ["Sleep Token"],
          artists: ["Guest"],
          artistMusicbrainzIds: ["guest"],
        }),
      }),
    });

    expect(store.keepArtist.mock.calls[0]).toEqual(["lib", "Sleep Token", null]);
  });

  it("names an album after its folder where no tag names it", async () => {
    const { store, albums } = memoryStore();
    const track = "/music/Untagged Record/01.mp3";

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], { [track]: tagsFor({ album: null }) }),
    });

    expect([...albums.values()][0]?.title).toBe("Untagged Record");
  });

  it("leaves a file whose size and time have not changed alone", async () => {
    const track = `${ALBUM}/01.flac`;
    const { store, tracks } = memoryStore([storedAt(track)]);
    const readTags = vi.fn(() => Promise.resolve(tagsFor()));

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], {}, { readTags }),
    });

    expect(readTags).not.toHaveBeenCalled();
    expect(tracks).toHaveLength(0);
    expect(result.updated).toBe(0);
  });

  it("reads everything again when forced to", async () => {
    const track = `${ALBUM}/01.flac`;
    const { store } = memoryStore([storedAt(track)]);

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      force: true,
      files: filesWith([fileAt(track)], { [track]: tagsFor() }),
    });

    expect(result.updated).toBe(1);
  });

  it("reads an unchanged record again where its cover has gone from the cache", async () => {
    const track = `${ALBUM}/01.flac`;
    const { store } = memoryStore([storedAt(track)]);
    const artwork = keptArtwork();
    const readTags = vi.fn(() => Promise.resolve(tagsFor()));

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store: { ...store, forgetMissingArtwork: vi.fn(() => Promise.resolve([track])) },
      artwork,
      files: filesWith(
        [fileAt(track)],
        {},
        { readTags, findFolderArt: () => Promise.resolve(`${ALBUM}/cover.jpg`) },
      ),
    });

    expect(readTags).toHaveBeenCalledWith(track);
    expect(result.updated).toBe(1);
    expect(store.setAlbumArtwork).toHaveBeenCalled();
  });

  it("does not ask after lost covers on a scan of part of the library", async () => {
    const track = `${ALBUM}/01.flac`;
    const { store } = memoryStore([storedAt(track)]);
    const forgetMissingArtwork = vi.fn(() => Promise.resolve([track]));

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store: { ...store, forgetMissingArtwork },
      artwork: keptArtwork(),
      isPartial: true,
      files: filesWith([fileAt(track)], { [track]: tagsFor() }),
    });

    expect(forgetMissingArtwork).not.toHaveBeenCalled();
  });

  it("removes what is no longer on the disk and tidies away what that leaves empty", async () => {
    const here = `${ALBUM}/01. Look To Windward.flac`;
    const { store } = memoryStore([storedAt("/music/gone.flac"), storedAt(here)]);

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(here)], { [here]: tagsFor() }),
    });

    expect(store.removeByPaths).toHaveBeenCalledWith("lib", ["/music/gone.flac"]);
    expect(store.prune).toHaveBeenCalledWith("lib");
    expect(result.removed).toBe(1);
  });

  it("removes nothing, and says so, when the library’s folder comes back empty", async () => {
    const { store } = memoryStore([storedAt("/music/one.flac"), storedAt("/music/two.flac")]);
    const onProblem = vi.fn();

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([], {}),
      onProblem,
    });

    expect(store.removeByPaths).not.toHaveBeenCalled();
    expect(result.removed).toBe(0);
    expect(onProblem).toHaveBeenCalledWith(
      "/music",
      expect.objectContaining({
        code: "server.library.scanLibrary.nothingWasFoundWhereThisLibrary",
      }),
    );
  });

  it("keeps tracks under a folder the walk could not read", async () => {
    const { store } = memoryStore([storedAt("/music/Sealed/track.flac")]);

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([], {}, {}, ["/music/Sealed"]),
    });

    expect(store.removeByPaths).not.toHaveBeenCalled();
    expect(result.removed).toBe(0);
  });

  it("reads one folder, removing only what is gone from it, without calling it a scan", async () => {
    const { store } = memoryStore([
      storedAt(`${ALBUM}/01 old.mp3`),
      storedAt("/music/Another Album/01.flac"),
    ]);

    await scanMusicLibrary({
      libraryId: "lib",
      root: ALBUM,
      isPartial: true,
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(`${ALBUM}/01.flac`)], {
        [`${ALBUM}/01.flac`]: tagsFor({ releaseGroupMusicbrainzId: "group" }),
      }),
    });

    expect(store.removeByPaths).toHaveBeenCalledWith("lib", [`${ALBUM}/01 old.mp3`]);
    expect(store.keepAlbum).toHaveBeenCalledWith(
      expect.objectContaining({ releaseGroupMusicbrainzId: "group" }),
    );
    expect(store.markScanned).not.toHaveBeenCalled();
  });

  describe("a track whose file goes missing", () => {
    const keeping = () => ({
      setAside: vi.fn((_libraryId: string, _paths: string[], _now: Date) => Promise.resolve()),
      markFound: vi.fn((_libraryId: string, _paths: string[]) => Promise.resolve()),
      listMissingSince: vi.fn((_libraryId: string, _before: Date) => Promise.resolve<string[]>([])),
    });
    const here = `${ALBUM}/01. Look To Windward.flac`;

    it("is set aside rather than removed, keeping its plays and favourites", async () => {
      const { store } = memoryStore([storedAt("/music/gone.flac"), storedAt(here)]);
      const kept = keeping();

      const result = await scanMusicLibrary({
        libraryId: "lib",
        root: "/music",
        store: { ...store, ...kept },
        artwork: keptArtwork(),
        files: filesWith([fileAt(here)], { [here]: tagsFor() }),
      });

      expect(kept.setAside).toHaveBeenCalledWith("lib", ["/music/gone.flac"], expect.any(Date));
      expect(store.removeByPaths).not.toHaveBeenCalled();
      expect(result).toMatchObject({ removed: 0, missing: 1 });
    });

    it("is no longer missing once it comes back", async () => {
      const { store } = memoryStore([
        { ...storedAt(here), missingSince: new Date("2026-10-01T00:00:00.000Z") },
      ]);
      const kept = keeping();

      const result = await scanMusicLibrary({
        libraryId: "lib",
        root: "/music",
        store: { ...store, ...kept },
        artwork: keptArtwork(),
        files: filesWith([fileAt(here)], { [here]: tagsFor() }),
      });

      expect(kept.markFound).toHaveBeenCalledWith("lib", [here]);
      expect(result).toMatchObject({ returned: 1 });
    });

    it("is removed once missing for thirty days, by a scan of the whole library", async () => {
      const { store } = memoryStore([storedAt(here)]);
      const kept = keeping();

      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-10-31T12:00:00.000Z"));
      kept.listMissingSince.mockResolvedValue(["/music/long gone.flac"]);

      try {
        await scanMusicLibrary({
          libraryId: "lib",
          root: "/music",
          store: { ...store, ...kept },
          artwork: keptArtwork(),
          files: filesWith([fileAt(here)], { [here]: tagsFor() }),
        });
      } finally {
        vi.useRealTimers();
      }

      expect(store.removeByPaths).toHaveBeenCalledWith("lib", ["/music/long gone.flac"]);
      expect(kept.listMissingSince).toHaveBeenCalledWith(
        "lib",
        new Date("2026-10-01T12:00:00.000Z"),
      );
    });

    it("is not removed for being long missing by a scan of one folder", async () => {
      const { store } = memoryStore([storedAt(here)]);
      const kept = keeping();

      kept.listMissingSince.mockResolvedValue(["/music/long gone.flac"]);

      await scanMusicLibrary({
        libraryId: "lib",
        root: ALBUM,
        isPartial: true,
        store: { ...store, ...kept },
        artwork: keptArtwork(),
        files: filesWith([fileAt(here)], { [here]: tagsFor() }),
      });

      expect(kept.listMissingSince).not.toHaveBeenCalled();
      expect(store.removeByPaths).not.toHaveBeenCalled();
    });

    it("sets nothing aside where the whole library has gone, in case it is unmounted", async () => {
      const { store } = memoryStore([storedAt(here)]);
      const kept = keeping();

      kept.listMissingSince.mockResolvedValue(["/music/long gone.flac"]);

      await scanMusicLibrary({
        libraryId: "lib",
        root: "/music",
        store: { ...store, ...kept },
        artwork: keptArtwork(),
        files: filesWith([], {}),
      });

      expect(kept.setAside).not.toHaveBeenCalled();
      expect(kept.listMissingSince).not.toHaveBeenCalled();
      expect(store.removeByPaths).not.toHaveBeenCalled();
    });

    it("is removed at once where an administrator left it out", async () => {
      const { store } = memoryStore([storedAt("/music/left.flac"), storedAt(here)]);
      const kept = keeping();
      const files = filesWith([fileAt(here)], { [here]: tagsFor() });

      await scanMusicLibrary({
        libraryId: "lib",
        root: "/music",
        store: { ...store, ...kept },
        artwork: keptArtwork(),
        files: {
          ...files,
          listFiles: () =>
            Promise.resolve({
              files: [fileAt(here)],
              unreadable: [],
              leftOut: ["/music/left.flac"],
            }),
        },
      });

      expect(store.removeByPaths).toHaveBeenCalledWith("lib", ["/music/left.flac"]);
      expect(kept.setAside).not.toHaveBeenCalled();
    });
  });

  it("reports a file it could not read as a track", async () => {
    const onProblem = vi.fn();
    const { store } = memoryStore();

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt("/music/broken.mp3")], { "/music/broken.mp3": null }),
      onProblem,
    });

    expect(result.failed).toBe(1);
    expect(onProblem).toHaveBeenCalledWith("/music/broken.mp3", expect.anything());
  });

  it("says why the reader could not read a track, in its own words", async () => {
    const onProblem = vi.fn();
    const { store } = memoryStore();

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith(
        [fileAt("/music/odd.mp3")],
        {},
        {
          readTags: () => Promise.reject(new Error("Unexpected end of the ID3 tag")),
        },
      ),
      onProblem,
    });

    expect(onProblem).toHaveBeenCalledWith(
      "/music/odd.mp3",
      expect.objectContaining({
        code: "server.library.unreadable.failed",
        values: { detail: "Unexpected end of the ID3 tag" },
      }),
    );
  });

  it("says why the reader could not read a track, where it gave no error to read", async () => {
    const onProblem = vi.fn();
    const { store } = memoryStore();

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith(
        [fileAt("/music/odd.mp3")],
        {},
        {
          // oxlint-disable-next-line typescript/prefer-promise-reject-errors -- a reader can reject with anything, which is what this checks
          readTags: () => Promise.reject("no frames"),
        },
      ),
      onProblem,
    });

    expect(onProblem).toHaveBeenCalledWith(
      "/music/odd.mp3",
      expect.objectContaining({
        code: "server.library.unreadable.failed",
        values: { detail: "no frames" },
      }),
    );
  });

  it("skips a track it could not keep, saying why, and keeps the rest", async () => {
    const onProblem = vi.fn();
    const { store, tracks } = memoryStore();
    const one = `${ALBUM}/01. Look To Windward.flac`;
    const two = `${ALBUM}/02. Emergence.flac`;
    const keepTrack = store.keepTrack;

    store.keepTrack = vi.fn((row: TrackRow) =>
      row.path === one ? Promise.reject(new Error("No values to set")) : keepTrack(row),
    );

    const result = await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(one), fileAt(two)], {
        [one]: tagsFor(),
        [two]: tagsFor({ title: "Emergence", trackNumber: 2 }),
      }),
      onProblem,
    });

    expect(result).toMatchObject({ added: 1, failed: 1 });
    expect(tracks.map((track) => track.title)).toEqual(["Emergence"]);
    expect(onProblem).toHaveBeenCalledWith(
      one,
      expect.objectContaining({
        code: "server.music.couldNotKeepTrack",
        values: { reason: "No values to set" },
      }),
    );
  });

  it("keeps an album’s cover from inside its first track, once", async () => {
    const { store } = memoryStore();
    const artwork = keptArtwork();
    const picture = { bytes: new Uint8Array([1]), contentType: "image/jpeg" };
    const one = `${ALBUM}/01.flac`;
    const two = `${ALBUM}/02.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork,
      files: filesWith([fileAt(one), fileAt(two)], {
        [one]: tagsFor({ picture }),
        [two]: tagsFor({ picture, trackNumber: 2 }),
      }),
    });

    expect(artwork.keep).toHaveBeenCalledTimes(1);
    expect(artwork.keep).toHaveBeenCalledWith("album", "album-1", { picture });
    expect(store.setAlbumArtwork).toHaveBeenCalledWith("album-1", "/cache/album-album-1.webp");
  });

  it("falls back to the cover image in the album’s folder", async () => {
    const { store } = memoryStore();
    const artwork = keptArtwork();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork,
      files: filesWith(
        [fileAt(track)],
        { [track]: tagsFor() },
        { findFolderArt: () => Promise.resolve(`${ALBUM}/cover.jpg`) },
      ),
    });

    expect(artwork.keep).toHaveBeenCalledWith("album", "album-1", { path: `${ALBUM}/cover.jpg` });
  });

  it("pictures an artist from the image kept beside their albums", async () => {
    const { store } = memoryStore();
    const artwork = keptArtwork();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork,
      files: filesWith(
        [fileAt(track)],
        { [track]: tagsFor() },
        { findArtistImage: () => Promise.resolve("/music/artist.jpg") },
      ),
    });

    expect(store.setArtistImage).toHaveBeenCalledWith("artist-1", "/cache/artist-artist-1.webp");
  });

  it("reads lyrics from beside the track where its tags have none", async () => {
    const { store, tracks } = memoryStore();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith(
        [fileAt(track)],
        { [track]: tagsFor() },
        { readSidecarLyrics: () => Promise.resolve("[00:01.00]Words") },
      ),
    });

    expect(tracks[0]?.lyrics).toBe("[00:01.00]Words");
  });

  it("prefers the lyrics in the tags over a file beside the track", async () => {
    const { store, tracks } = memoryStore();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith(
        [fileAt(track)],
        { [track]: tagsFor({ lyrics: "Tagged" }) },
        { readSidecarLyrics: () => Promise.resolve("Beside") },
      ),
    });

    expect(tracks[0]?.lyrics).toBe("Tagged");
  });

  it("stops where the scan is cancelled", async () => {
    const { store, tracks } = memoryStore();
    const track = `${ALBUM}/01.flac`;

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      isCancelled: () => true,
      files: filesWith([fileAt(track)], { [track]: tagsFor() }),
    });

    expect(tracks).toHaveLength(0);
  });

  it("reads a track again when lyrics are dropped in beside it later", async () => {
    const track = `${ALBUM}/05. Caramel.flac`;
    const lyrics = `${ALBUM}/05. Caramel.lrc`;
    const { store, tracks } = memoryStore([storedAt(track)]);

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith(
        [fileAt(track), fileAt(lyrics, 20, 99)],
        { [track]: tagsFor() },
        { readSidecarLyrics: () => Promise.resolve("[00:01.00]Words") },
      ),
    });

    expect(tracks[0]).toMatchObject({ lyrics: "[00:01.00]Words", lyricsModifiedAtMs: 99 });
  });

  it("leaves a track alone whose lyrics file has not changed", async () => {
    const track = `${ALBUM}/05. Caramel.flac`;
    const { store, tracks } = memoryStore([storedAt(track, 99)]);

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track), fileAt(`${ALBUM}/05. Caramel.lrc`, 20, 99)], {
        [track]: tagsFor(),
      }),
    });

    expect(tracks).toHaveLength(0);
  });

  it("reads a track again when its lyrics file is taken away", async () => {
    const track = `${ALBUM}/05. Caramel.flac`;
    const { store, tracks } = memoryStore([storedAt(track, 99)]);

    await scanMusicLibrary({
      libraryId: "lib",
      root: "/music",
      store,
      artwork: keptArtwork(),
      files: filesWith([fileAt(track)], { [track]: tagsFor() }),
    });

    expect(tracks[0]).toMatchObject({ lyrics: null, lyricsModifiedAtMs: null });
  });
});
