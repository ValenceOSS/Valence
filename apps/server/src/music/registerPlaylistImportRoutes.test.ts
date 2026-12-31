import { OpenAPIHono } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";
import { registerPlaylistImportRoutes } from "@ValenceServer/music/registerPlaylistImportRoutes";
import type { PlaylistImports } from "@ValenceServer/playlists/import/createPlaylistImports";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

const MADE = {
  playlistId: "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0b",
  name: "Imported",
  songs: 2,
  matched: 1,
  skipped: 0,
};

const anImporter = (made: Awaited<ReturnType<PlaylistImports["start"]>>) =>
  ({
    listenBrainz: vi.fn(() => Promise.resolve([])),
    start: vi.fn(() => Promise.resolve(made)),
    bringUpToDate: vi.fn(() => Promise.resolve()),
    follow: vi.fn(() => Promise.resolve(true)),
    readAgain: vi.fn(() => Promise.resolve()),
  }) satisfies PlaylistImports;

const aServer = (imports: PlaylistImports, viewer: Viewer | null) => {
  const app = new OpenAPIHono();

  registerPlaylistImportRoutes(app, { imports, viewerOf: () => Promise.resolve(viewer) });

  return app;
};

const VIEWER: Viewer = { kind: "account", accountId: "a", profileId: "p", isAdministrator: false };

const importing = (app: OpenAPIHono) =>
  app.request("/api/music/playlists/import", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      source: { kind: "spotify", url: "https://open.spotify.com/playlist/x" },
    }),
  });

describe("registerPlaylistImportRoutes", () => {
  it("imports a playlist and says what was made", async () => {
    const answer = await importing(aServer(anImporter(MADE), VIEWER));

    expect(answer.status).toBe(201);
    expect(await answer.json()).toEqual(MADE);
  });

  it("says why a playlist could not be imported", async () => {
    expect((await importing(aServer(anImporter("noKey"), VIEWER))).status).toBe(422);
    expect((await importing(aServer(anImporter("unread"), VIEWER))).status).toBe(422);
    expect((await importing(aServer(anImporter(null), VIEWER))).status).toBe(401);
  });

  it("imports only for a signed-in profile", async () => {
    expect((await importing(aServer(anImporter(MADE), null))).status).toBe(401);
    expect(
      (await importing(aServer(anImporter(MADE), { ...VIEWER, profileId: null }))).status,
    ).toBe(401);
    expect((await importing(aServer(anImporter(MADE), { kind: "server" }))).status).toBe(401);
  });

  it("lists a ListenBrainz user’s playlists to somebody signed in", async () => {
    const imports = anImporter(MADE);

    expect(
      await (
        await aServer(imports, VIEWER).request("/api/music/playlists/import/listenbrainz?user=rob")
      ).json(),
    ).toEqual({ playlists: [] });
    expect(imports.listenBrainz).toHaveBeenCalledWith("rob");
    expect(
      (await aServer(imports, null).request("/api/music/playlists/import/listenbrainz?user=rob"))
        .status,
    ).toBe(401);
  });

  it("follows a playlist being looked at, and says where there is none", async () => {
    const imports = anImporter(null);
    const app = aServer(imports, VIEWER);
    const id = "00000000-0000-4000-8000-000000000001";

    expect((await app.request(`/api/music/playlists/${id}/follow`, { method: "PUT" })).status).toBe(
      204,
    );
    expect(imports.follow).toHaveBeenCalledWith(VIEWER, id);

    imports.follow.mockResolvedValueOnce(false);

    expect((await app.request(`/api/music/playlists/${id}/follow`, { method: "PUT" })).status).toBe(
      404,
    );
  });
});
