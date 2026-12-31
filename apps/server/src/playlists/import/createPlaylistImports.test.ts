import { describe, expect, it, vi } from "vitest";
import { createPlaylistImports } from "@ValenceServer/playlists/import/createPlaylistImports";
import type { PlaylistSummary } from "@ValenceContracts/schemas/Playlist";
import type { PlaylistImportSource } from "@ValenceContracts/schemas/PlaylistImportSource";
import type { PlaylistService } from "@ValenceServer/playlists/PlaylistService";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { ImportedList } from "@ValenceServer/playlists/import/ImportedSong";
import type { PlaylistImportStore } from "@ValenceServer/playlists/import/PlaylistImportStore";

const VIEWER: Viewer = { kind: "account", accountId: "a", profileId: "p", isAdministrator: false };

const PLAYLIST_ID = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0b";

const SPOTIFY: PlaylistImportSource = {
  kind: "spotify",
  url: "https://open.spotify.com/playlist/x",
};

const LIST: ImportedList = {
  name: "From Spotify",
  songs: [
    { title: " One ", artist: "A", album: "" },
    { title: "Two", artist: "B", album: "Beta", albumType: "single" },
    { title: "   ", artist: "Nobody", album: null },
  ],
  skipped: 2,
};

const SUMMARY: PlaylistSummary = {
  id: PLAYLIST_ID,
  name: "Made",
  description: null,
  isShared: false,
  isOrdered: false,
  isMine: true,
  owner: null,
  entryCount: 0,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 0,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  catalogueUrl: null,
  isPreview: false,
  isSmart: false,
  rules: null,
  updatedAt: "2026-12-04T00:00:00.000Z",
};

const somePlaylists = (made: PlaylistSummary | null = SUMMARY) =>
  ({
    list: vi.fn((): Promise<PlaylistSummary[]> => Promise.resolve([])),
    read: vi.fn(),
    fillsItself: vi.fn(),
    create: vi.fn((_viewer: Viewer, input: { name: string }) =>
      Promise.resolve(made === null ? null : { ...made, name: input.name }),
    ),
    update: vi.fn(),
    remove: vi.fn(),
    findSongs: vi.fn(() => Promise.resolve(["track-1", null])),
    replaceEntries: vi.fn(() => Promise.resolve(2)),
    add: vi.fn(() => Promise.resolve(2)),
    move: vi.fn(),
    drop: vi.fn(),
    dropMany: vi.fn(),
    readArtwork: vi.fn(),
    saveArtwork: vi.fn(),
    dropArtwork: vi.fn(),
    link: vi.fn(),
    unlink: vi.fn(),
  }) satisfies PlaylistService;

const aStore = (
  kept: Awaited<ReturnType<PlaylistImportStore["read"]>> = null,
  from: string[] = [],
) =>
  ({
    read: vi.fn(() => Promise.resolve(kept)),
    keep: vi.fn(() => Promise.resolve()),
    playlistsFrom: vi.fn(() => Promise.resolve(from)),
    follow: vi.fn(() => Promise.resolve()),
  }) satisfies PlaylistImportStore;

const imports = (overrides: Partial<Parameters<typeof createPlaylistImports>[0]> = {}) =>
  createPlaylistImports({
    playlists: somePlaylists(),
    store: aStore(),
    read: () => Promise.resolve(LIST),
    listenBrainz: () => Promise.resolve([]),
    ...overrides,
  });

describe("createPlaylistImports", () => {
  it("makes a playlist of the songs read, the library’s where it has them and asked for where not", async () => {
    const playlists = somePlaylists();
    const store = aStore();

    await expect(
      imports({ playlists, store }).start(VIEWER, { source: SPOTIFY, keepsSynced: true }),
    ).resolves.toEqual({
      playlistId: PLAYLIST_ID,
      name: "From Spotify",
      songs: 2,
      matched: 1,
      skipped: 3,
    });
    expect(playlists.findSongs).toHaveBeenCalledWith(VIEWER, [
      { title: "One", artist: "A", album: null },
      { title: "Two", artist: "B", album: "Beta", albumType: "single" },
    ]);
    expect(playlists.add).toHaveBeenCalledWith(VIEWER, PLAYLIST_ID, [
      "track-1",
      { title: "Two", artist: "B", album: "Beta", albumType: "single", releaseId: null },
    ]);
    expect(store.keep).toHaveBeenCalledWith(PLAYLIST_ID, SPOTIFY, true);
  });

  it("opens the playlist already kept in step with the same source, reading it again once a run out of sight", async () => {
    const playlists = somePlaylists();
    const read = vi.fn(() => Promise.resolve(LIST));

    playlists.list.mockResolvedValue([
      { ...SUMMARY, isMine: true, entryCount: 50, missingCount: 8, lostCount: 2 },
    ]);

    const opened = imports({ playlists, store: aStore(null, [PLAYLIST_ID]), read });

    await expect(opened.start(VIEWER, { source: SPOTIFY, keepsSynced: true })).resolves.toEqual({
      playlistId: PLAYLIST_ID,
      name: SUMMARY.name,
      songs: 58,
      matched: 50,
      skipped: 0,
    });
    await opened.start(VIEWER, { source: SPOTIFY, keepsSynced: true });

    expect(read).toHaveBeenCalledTimes(1);
    expect(playlists.create).not.toHaveBeenCalled();
  });

  it("lets what waits on reading an existing copy’s source again wait until that reading is done", async () => {
    const playlists = somePlaylists();
    let finish = (): void => undefined;
    const read = vi.fn(
      async () =>
        new Promise<typeof LIST>((done) => {
          finish = () => {
            done(LIST);
          };
        }),
    );

    playlists.list.mockResolvedValue([{ ...SUMMARY, isMine: true }]);

    const opened = imports({ playlists, store: aStore(null, [PLAYLIST_ID]), read });
    let isDone = false;

    await opened.start(VIEWER, { source: SPOTIFY, keepsSynced: true });
    void opened.readAgain(PLAYLIST_ID).then(() => {
      isDone = true;
    });
    await Promise.resolve();

    expect(isDone).toBe(false);

    finish();

    await vi.waitFor(() => {
      expect(isDone).toBe(true);
    });
    await expect(opened.readAgain("another")).resolves.toBeUndefined();
  });

  it("gives a playlist its source’s cover, when made and when one already followed has none", async () => {
    const cover = { body: new Uint8Array([1]), contentType: "image/jpeg" };
    const coverOf = vi.fn(() => Promise.resolve(cover));
    const made = somePlaylists();

    await imports({ playlists: made, coverOf }).start(VIEWER, { source: SPOTIFY });

    await vi.waitFor(() => {
      expect(made.saveArtwork).toHaveBeenCalledWith(VIEWER, PLAYLIST_ID, cover);
    });

    const followed = somePlaylists();

    followed.list.mockResolvedValue([{ ...SUMMARY, isMine: true }]);

    await imports({ playlists: followed, store: aStore(null, [PLAYLIST_ID]), coverOf }).start(
      VIEWER,
      { source: SPOTIFY, keepsSynced: true },
    );

    await vi.waitFor(() => {
      expect(followed.saveArtwork).toHaveBeenCalledWith(VIEWER, PLAYLIST_ID, cover);
    });

    const covered = somePlaylists();

    covered.list.mockResolvedValue([{ ...SUMMARY, isMine: true, hasOwnArtwork: true }]);

    await imports({ playlists: covered, store: aStore(null, [PLAYLIST_ID]), coverOf }).start(
      VIEWER,
      { source: SPOTIFY, keepsSynced: true },
    );

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(covered.saveArtwork).not.toHaveBeenCalled();
  });

  it("gives a synced playlist without a cover its source’s when it is brought up to date", async () => {
    const cover = { body: new Uint8Array([1]), contentType: "image/jpeg" };
    const playlists = somePlaylists();

    playlists.list.mockResolvedValue([{ ...SUMMARY, isMine: true }]);

    await imports({
      playlists,
      store: aStore({ source: SPOTIFY, syncedAt: new Date() }),
      coverOf: () => Promise.resolve(cover),
    }).bringUpToDate(VIEWER, PLAYLIST_ID);

    await vi.waitFor(() => {
      expect(playlists.saveArtwork).toHaveBeenCalledWith(VIEWER, PLAYLIST_ID, cover);
    });
  });

  it("names the playlist as asked, or after where it came from, and keeps a file in step with nothing", async () => {
    const playlists = somePlaylists();
    const store = aStore();
    const file: PlaylistImportSource = { kind: "file", fileName: "a.m3u", text: "" };

    await imports({ playlists, store }).start(VIEWER, { source: SPOTIFY, name: "Mine" });
    await imports({ playlists, store, read: () => Promise.resolve({ ...LIST, name: null }) }).start(
      VIEWER,
      { source: file, keepsSynced: true },
    );

    expect(playlists.create).toHaveBeenNthCalledWith(1, VIEWER, { name: "Mine" });
    expect(playlists.create).toHaveBeenNthCalledWith(2, VIEWER, { name: "file" });
    expect(store.keep).not.toHaveBeenCalled();
  });

  it("says why nothing was made: the list could not be read, needs a key, or the playlist could not be", async () => {
    await expect(
      imports({ read: () => Promise.resolve(null) }).start(VIEWER, { source: SPOTIFY }),
    ).resolves.toBe("unread");
    await expect(
      imports({ read: () => Promise.resolve("noKey") }).start(VIEWER, { source: SPOTIFY }),
    ).resolves.toBe("noKey");
    await expect(
      imports({ playlists: somePlaylists(null) }).start(VIEWER, { source: SPOTIFY }),
    ).resolves.toBeNull();
  });

  it("brings a kept playlist up to date once it is six hours old", async () => {
    const playlists = somePlaylists();
    const store = aStore({ source: SPOTIFY, syncedAt: new Date(0) });

    await imports({ playlists, store, now: () => 7 * 60 * 60 * 1000 }).bringUpToDate(
      VIEWER,
      PLAYLIST_ID,
    );

    expect(playlists.replaceEntries).toHaveBeenCalledWith(VIEWER, PLAYLIST_ID, [
      "track-1",
      { title: "Two", artist: "B", album: "Beta", albumType: "single", releaseId: null },
    ]);
    expect(store.keep).toHaveBeenCalledWith(PLAYLIST_ID, SPOTIFY);
  });

  it("leaves alone a playlist that is not kept in step, or was brought up to date lately", async () => {
    const playlists = somePlaylists();

    await imports({ playlists }).bringUpToDate(VIEWER, PLAYLIST_ID);
    await imports({
      playlists,
      store: aStore({ source: SPOTIFY, syncedAt: new Date(0) }),
      now: () => 60 * 1000,
    }).bringUpToDate(VIEWER, PLAYLIST_ID);

    expect(playlists.replaceEntries).not.toHaveBeenCalled();
  });

  it("still notes the time where the list could not be read, so it is not asked for again at once", async () => {
    const store = aStore({ source: SPOTIFY, syncedAt: new Date(0) });
    const playlists = somePlaylists();

    await imports({
      playlists,
      store,
      read: () => Promise.resolve(null),
      now: () => 7 * 60 * 60 * 1000,
    }).bringUpToDate(VIEWER, PLAYLIST_ID);

    expect(playlists.replaceEntries).not.toHaveBeenCalled();
    expect(store.keep).toHaveBeenCalledWith(PLAYLIST_ID, SPOTIFY);
  });

  it("keeps a playlist opened only to look at out of the profile’s own, until it is followed", async () => {
    const store = aStore();

    await imports({ store }).start(VIEWER, { source: SPOTIFY, keepsSynced: true, isPreview: true });

    expect(store.keep).toHaveBeenCalledWith(PLAYLIST_ID, SPOTIFY, false);

    const playlists = somePlaylists();

    playlists.list.mockResolvedValue([{ ...SUMMARY, isMine: true, isPreview: true }]);

    await expect(imports({ playlists, store }).follow(VIEWER, PLAYLIST_ID)).resolves.toBe(true);
    expect(store.follow).toHaveBeenCalledWith(PLAYLIST_ID);
  });

  it("follows nothing that is not being looked at", async () => {
    const store = aStore();
    const playlists = somePlaylists();

    playlists.list.mockResolvedValue([{ ...SUMMARY, isMine: true }]);

    await expect(imports({ playlists, store }).follow(VIEWER, PLAYLIST_ID)).resolves.toBe(false);
    expect(store.follow).not.toHaveBeenCalled();
  });
});
