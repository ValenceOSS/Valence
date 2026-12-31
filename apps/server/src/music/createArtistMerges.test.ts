import { describe, expect, it, vi } from "vitest";
import { createArtistMerges } from "@ValenceServer/music/createArtistMerges";
import type { ArtistMergingStore } from "@ValenceServer/music/ArtistMergingStore";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

/**
 * A store that separates a name from one artist, with the songs given.
 *
 * @param paths - The artist's songs.
 * @returns The store.
 */
const aStore = (paths: string[]): ArtistMergingStore => ({
  listArtistAliases: vi.fn(() => Promise.resolve(["O. Grey"])),
  mergeArtists: vi.fn(() => Promise.resolve(true)),
  separateArtistAlias: vi.fn((artistId: string) =>
    Promise.resolve(artistId === "grey" ? { libraryId: "music", paths } : null),
  ),
  matchArtist: vi.fn((artistId: string) => Promise.resolve({ artistId })),
});

const WEB: MusicWeb = {
  json: vi.fn(() =>
    Promise.resolve({
      artists: [{ id: "00000000-0000-4000-8000-0000000000aa", name: "Ossian Grey" }],
    }),
  ),
  bytes: vi.fn(() => Promise.resolve(null)),
  text: vi.fn(() => Promise.resolve(null)),
};

describe("createArtistMerges", () => {
  it("reads the artist’s songs again once a name is separated, answering with the job", async () => {
    const readAgain = vi.fn(() => Promise.resolve("job-1"));
    const merges = createArtistMerges({ store: aStore(["/music/a.flac"]), web: WEB, readAgain });

    await expect(merges.separate("grey", "O. Grey")).resolves.toEqual({ jobId: "job-1" });
    expect(readAgain).toHaveBeenCalledWith("music", ["/music/a.flac"]);
  });

  it("reads nothing again where the artist has no songs, or the name was never merged", async () => {
    const readAgain = vi.fn(() => Promise.resolve("job-1"));
    const merges = createArtistMerges({ store: aStore([]), web: WEB, readAgain });

    await expect(merges.separate("grey", "O. Grey")).resolves.toEqual({ jobId: null });
    await expect(merges.separate("nobody", "O. Grey")).resolves.toBeNull();
    expect(readAgain).not.toHaveBeenCalled();
  });

  it("lists and merges through the store", async () => {
    const store = aStore([]);
    const merges = createArtistMerges({ store, web: WEB, readAgain: vi.fn() });

    await expect(merges.aliasesOf("grey")).resolves.toEqual(["O. Grey"]);
    await expect(merges.match("grey", "grey-id")).resolves.toEqual({ artistId: "grey" });
    await expect(merges.search("ossian")).resolves.toEqual([
      expect.objectContaining({ kind: "artist", title: "Ossian Grey" }),
    ]);
    await expect(merges.merge("grey", ["other"])).resolves.toBe(true);
    expect(store.mergeArtists).toHaveBeenCalledWith("grey", ["other"]);
  });
});
