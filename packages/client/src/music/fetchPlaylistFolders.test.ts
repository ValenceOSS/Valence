import { afterEach, describe, expect, it, vi } from "vitest";
import {
  changePlaylistFolder,
  createPlaylistFolder,
  fetchPlaylistFolders,
  filePlaylist,
  removePlaylistFolder,
} from "@ValenceClient/music/fetchPlaylistFolders";

const FOLDER = { id: "00000000-0000-4000-8000-0000000000f1", parentId: null, name: "Moving" };

/**
 * Answers every request with the same status and body.
 */
const answering = (status: number, body: object = {}) => {
  const fetched = vi.fn(() =>
    Promise.resolve(
      status === 204 ? new Response(null, { status }) : Response.json(body, { status }),
    ),
  );

  vi.stubGlobal("fetch", fetched);

  return fetched;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchPlaylistFolders", () => {
  it("reads the folders, and none from a server too old to keep them", async () => {
    answering(200, { folders: [FOLDER], filed: [] });

    expect(await fetchPlaylistFolders()).toEqual({ folders: [FOLDER], filed: [] });

    answering(404);

    expect(await fetchPlaylistFolders()).toEqual({ folders: [], filed: [] });
  });

  it("fails rather than saying there are no folders where the server failed or was not reached", async () => {
    answering(502);

    await expect(fetchPlaylistFolders()).rejects.toThrow();

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline"))),
    );

    await expect(fetchPlaylistFolders()).rejects.toThrow();
  });

  it("makes and changes a folder, reading back what came of it", async () => {
    const fetched = answering(201, FOLDER);

    expect(await createPlaylistFolder("Moving", null)).toEqual(FOLDER);
    expect(fetched).toHaveBeenCalledWith(
      "/api/playlist-folders",
      expect.objectContaining({ method: "POST", body: '{"name":"Moving","parentId":null}' }),
    );

    answering(409);

    expect(await changePlaylistFolder(FOLDER.id, { parentId: FOLDER.id })).toBeNull();
  });

  it("removes a folder and files a playlist", async () => {
    const fetched = answering(204);

    expect(await removePlaylistFolder(FOLDER.id)).toBe(true);
    expect(await filePlaylist("p1", null)).toBe(true);
    expect(fetched).toHaveBeenLastCalledWith(
      "/api/playlists/p1/folder",
      expect.objectContaining({ method: "PUT", body: '{"folderId":null}' }),
    );
  });
});
