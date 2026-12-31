import { OpenAPIHono } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";
import { registerPlaylistFolderRoutes } from "@ValenceServer/music/registerPlaylistFolderRoutes";
import type { PlaylistFolderStore } from "@ValenceServer/playlists/folders/PlaylistFolderStore";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

const FOLDER_ID = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0b";
const PLAYLIST_ID = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0c";
const FOLDER = { id: FOLDER_ID, parentId: null, name: "Workouts" };

const VIEWER: Viewer = { kind: "account", accountId: "a", profileId: "p", isAdministrator: false };

/**
 * Folders that hold one, and answer each change as given.
 */
const someFolders = (changed: Awaited<ReturnType<PlaylistFolderStore["change"]>>) =>
  ({
    read: vi.fn(() => Promise.resolve({ folders: [FOLDER], filed: [] })),
    create: vi.fn((_profileId: string, name: string, parentId: string | null) =>
      Promise.resolve(
        parentId === null
          ? { kind: "changed" as const, folder: { ...FOLDER, name } }
          : parentId === FOLDER_ID
            ? { kind: "tooDeep" as const }
            : { kind: "missing" as const },
      ),
    ),
    change: vi.fn(() => Promise.resolve(changed)),
    remove: vi.fn((_profileId: string, folderId: string) =>
      Promise.resolve(folderId === FOLDER_ID),
    ),
    file: vi.fn(() => Promise.resolve(true)),
  }) satisfies PlaylistFolderStore;

const aServer = (folders: PlaylistFolderStore, viewer: Viewer | null, isSeen = true) => {
  const app = new OpenAPIHono();

  registerPlaylistFolderRoutes(app, {
    folders,
    canSee: () => Promise.resolve(isSeen),
    viewerOf: () => Promise.resolve(viewer),
  });

  return app;
};

const ask = (app: OpenAPIHono, path: string, method = "GET", body?: object) =>
  app.request(path, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

describe("registerPlaylistFolderRoutes", () => {
  it("lists the folders, and makes one at the top", async () => {
    const app = aServer(someFolders({ kind: "changed", folder: FOLDER }), VIEWER);

    expect(await (await ask(app, "/api/playlist-folders")).json()).toEqual({
      folders: [FOLDER],
      filed: [],
    });

    const made = await ask(app, "/api/playlist-folders", "POST", { name: "Runs" });

    expect(made.status).toBe(201);
    expect(await made.json()).toEqual({ ...FOLDER, name: "Runs" });
    expect(
      (
        await ask(app, "/api/playlist-folders", "POST", {
          name: "Runs",
          parentId: PLAYLIST_ID,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await ask(app, "/api/playlist-folders", "POST", {
          name: "Runs",
          parentId: FOLDER_ID,
        })
      ).status,
    ).toBe(409);
  });

  it("refuses to put a folder inside itself, and says where there is no such folder", async () => {
    const looping = aServer(someFolders({ kind: "loop" }), VIEWER);
    const missing = aServer(someFolders({ kind: "missing" }), VIEWER);
    const path = `/api/playlist-folders/${FOLDER_ID}`;

    expect((await ask(looping, path, "PATCH", { parentId: PLAYLIST_ID })).status).toBe(409);
    expect((await ask(missing, path, "PATCH", { name: "Runs" })).status).toBe(404);
    expect(
      (
        await ask(aServer(someFolders({ kind: "tooDeep" }), VIEWER), path, "PATCH", {
          parentId: PLAYLIST_ID,
        })
      ).status,
    ).toBe(409);
  });

  it("removes a folder, and files a playlist only where the profile can see it", async () => {
    const folders = someFolders({ kind: "changed", folder: FOLDER });
    const filing = `/api/playlists/${PLAYLIST_ID}/folder`;

    expect(
      (await ask(aServer(folders, VIEWER), `/api/playlist-folders/${FOLDER_ID}`, "DELETE")).status,
    ).toBe(204);
    expect(
      (await ask(aServer(folders, VIEWER), filing, "PUT", { folderId: FOLDER_ID })).status,
    ).toBe(204);
    expect(
      (await ask(aServer(folders, VIEWER, false), filing, "PUT", { folderId: FOLDER_ID })).status,
    ).toBe(404);
  });

  it("keeps folders to a signed-in profile", async () => {
    const folders = someFolders({ kind: "changed", folder: FOLDER });

    expect((await ask(aServer(folders, null), "/api/playlist-folders")).status).toBe(401);
    expect(
      (await ask(aServer(folders, { ...VIEWER, profileId: null }), "/api/playlist-folders")).status,
    ).toBe(401);
  });
});
