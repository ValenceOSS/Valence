import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { usePlaylistTree } from "@ValenceClient/music/usePlaylistTree";

const PLAYLIST = {
  id: "00000000-0000-4000-8000-0000000000a1",
  name: "Gym",
  description: null,
  isShared: false,
  isOrdered: false,
  isMine: true,
  owner: null,
  entryCount: 1,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 60,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const FOLDER = { id: "00000000-0000-4000-8000-0000000000f1", parentId: null, name: "Moving" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("usePlaylistTree", () => {
  it("files the playlists in their folders once both are read", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string) =>
        Promise.resolve(
          Response.json(
            input === "/api/playlist-folders"
              ? { folders: [FOLDER], filed: [{ playlistId: PLAYLIST.id, folderId: FOLDER.id }] }
              : { playlists: [PLAYLIST] },
          ),
        ),
      ),
    );

    const { result } = renderHookInACache(() => usePlaylistTree());

    await waitFor(() => {
      expect(result.current.tree.folders[0]?.playlists.map((one) => one.name)).toEqual(["Gym"]);
    });
    expect(result.current.tree.playlists).toEqual([]);
    expect(result.current.isReading).toBe(false);
  });
});
