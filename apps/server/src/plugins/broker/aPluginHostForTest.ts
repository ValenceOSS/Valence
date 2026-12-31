/* oxlint-disable valence/no-hard-coded-strings -- stands in for a plugin host in tests */
import { vi } from "vitest";
import { A_PLUGIN_MEDIA_FOR_TEST } from "@ValenceServer/plugins/broker/A_PLUGIN_MEDIA_FOR_TEST";
import type { PluginHost } from "@ValenceServer/plugins/broker/PluginHost";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

/**
 * A host whose every call answers plainly and can be inspected, for tests of what calls it.
 *
 * @returns The host.
 */
const aPluginHostForTest = (): PluginHost => ({
  viewerOf: vi.fn((profileId: string) =>
    Promise.resolve({
      kind: "account" as const,
      accountId: "a1",
      profileId,
      isAdministrator: false,
      lockedLibraries: ["locked"],
    }),
  ),
  profiles: {
    read: vi.fn((id: string) =>
      Promise.resolve(
        id === "gone"
          ? null
          : { id, name: `Profile ${id}`, accountId: "a1", isChild: id.startsWith("child") },
      ),
    ),
  },
  library: {
    get: vi.fn(() => Promise.resolve(A_PLUGIN_MEDIA_FOR_TEST)),
    search: vi.fn(() => Promise.resolve([A_PLUGIN_MEDIA_FOR_TEST])),
    findByExternalId: vi.fn(() => Promise.resolve([A_PLUGIN_MEDIA_FOR_TEST])),
    episodes: vi.fn(() => Promise.resolve([A_PLUGIN_MEDIA_FOR_TEST])),
    list: vi.fn(() => Promise.resolve({ items: [A_PLUGIN_MEDIA_FOR_TEST], next: null })),
    children: vi.fn(() => Promise.resolve([A_PLUGIN_MEDIA_FOR_TEST])),
    details: vi.fn(() => Promise.resolve([])),
    sees: vi.fn(() => Promise.resolve(true)),
  },
  viewing: {
    progress: vi.fn(() => Promise.resolve([])),
    markWatched: vi.fn(() => Promise.resolve()),
    markUnwatched: vi.fn(() => Promise.resolve()),
    state: vi.fn(() => Promise.resolve([])),
    favourite: vi.fn(() => Promise.resolve({ isKept: true })),
    rate: vi.fn(() => Promise.resolve({ isKept: true })),
    favourites: vi.fn(() => Promise.resolve([])),
  },
  requests: {
    searchCatalogue: vi.fn(() => Promise.resolve([])),
    create: vi.fn(() => Promise.resolve({ status: "made" as const })),
    missingAlbums: vi.fn(() => Promise.resolve({ isMatching: false, albums: [] })),
  },
  playlists: {
    list: vi.fn(() => Promise.resolve([{ id: "pl1", name: "Mine" }])),
    create: vi.fn(() => Promise.resolve({ id: "pl2" })),
    add: vi.fn(() => Promise.resolve()),
    read: vi.fn((_viewer: Viewer, playlistId: string) =>
      Promise.resolve({
        id: playlistId,
        name: "Mine",
        entries: [{ entryId: "e1", mediaId: "m1", missing: null }],
      }),
    ),
    drop: vi.fn(() => Promise.resolve()),
    dropMany: vi.fn(() => Promise.resolve()),
    rename: vi.fn(() => Promise.resolve()),
    remove: vi.fn(() => Promise.resolve()),
  },
  music: {
    findTrack: vi.fn(() => Promise.resolve(null)),
    albums: vi.fn(() => Promise.resolve([])),
    genres: vi.fn(() => Promise.resolve([])),
    inGenre: vi.fn(() => Promise.resolve([])),
    lyrics: vi.fn(() => Promise.resolve(null)),
    similar: vi.fn(() => Promise.resolve([])),
    topSongs: vi.fn(() => Promise.resolve([])),
    aboutArtist: vi.fn(() => Promise.resolve(null)),
    recordPlay: vi.fn(() => Promise.resolve()),
    nowPlaying: vi.fn(() => Promise.resolve()),
  },
  notifications: { send: vi.fn(() => Promise.resolve()) },
  events: { emit: vi.fn(() => Promise.resolve()) },
  jobs: {
    waiting: vi.fn(() => Promise.resolve(0)),
    enqueue: vi.fn(() => Promise.resolve("job-1")),
    progress: vi.fn(),
  },
});

export { aPluginHostForTest };
