import { OpenAPIHono } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";
import { serveAudiobookDiscovery } from "@ValenceServer/api/serveAudiobookDiscovery";
import type { AudiobookDiscoveryService } from "@ValenceServer/books/discover/AudiobookDiscoveryService";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

const VIEWER: Viewer = {
  kind: "account",
  accountId: "a",
  profileId: "pat",
  isAdministrator: false,
};

const someDiscovery = () =>
  ({
    discover: vi.fn(() => Promise.resolve({ shelves: [] })),
    requestKey: vi.fn(() => Promise.resolve(42)),
    preferences: vi.fn(() => Promise.resolve({ follows: [], hidden: [] })),
    follow: vi.fn(() => Promise.resolve()),
    unfollow: vi.fn(() => Promise.resolve()),
    hide: vi.fn(() => Promise.resolve()),
    unhide: vi.fn(() => Promise.resolve()),
  }) satisfies AudiobookDiscoveryService;

const aServer = (discovery: AudiobookDiscoveryService | undefined) => {
  const app = new OpenAPIHono();

  serveAudiobookDiscovery(app, {
    audiobookDiscovery: discovery,
    viewerOf: (headers) => Promise.resolve(headers.has("x-profile") ? VIEWER : null),
    readProfileId: (headers) => Promise.resolve(headers.get("x-profile")),
  });

  return app;
};

const AS_PAT = { headers: { "x-profile": "pat" } };

const sending = (method: string, body: object, isSignedIn = true) => ({
  method,
  headers: {
    ...(isSignedIn ? { "x-profile": "pat" } : {}),
    "content-type": "application/json",
  },
  body: JSON.stringify(body),
});

const FOLLOW = { kind: "series", key: "S1", name: "Mistborn" };

describe("serveAudiobookDiscovery", () => {
  it("reads the shelves of audiobooks to hear and the key to request one by", async () => {
    const discovery = someDiscovery();
    const app = aServer(discovery);

    expect(await (await app.request("/api/books/discover", AS_PAT)).json()).toEqual({
      shelves: [],
    });
    expect(discovery.discover).toHaveBeenCalledWith(VIEWER, "pat");
    expect(
      await (
        await app.request("/api/books/discover/request-key?title=Dune&author=Herbert", AS_PAT)
      ).json(),
    ).toEqual({ openLibraryId: 42 });
    await app.request("/api/books/discover/request-key?title=Beowulf", AS_PAT);
    expect(discovery.requestKey).toHaveBeenLastCalledWith("Beowulf", null);
  });

  it("reads and changes what a profile follows and has hidden", async () => {
    const discovery = someDiscovery();
    const app = aServer(discovery);
    const hidden = { kind: "genre", key: "romance", name: "Romance" };

    expect(await (await app.request("/api/books/discover/preferences", AS_PAT)).json()).toEqual({
      follows: [],
      hidden: [],
    });
    expect((await app.request("/api/books/discover/follows", sending("PUT", FOLLOW))).status).toBe(
      204,
    );
    expect(
      (await app.request("/api/books/discover/follows/series/S1", { ...AS_PAT, method: "DELETE" }))
        .status,
    ).toBe(204);
    expect((await app.request("/api/books/discover/hidden", sending("PUT", hidden))).status).toBe(
      204,
    );
    expect(
      (
        await app.request("/api/books/discover/hidden/genre/romance", {
          ...AS_PAT,
          method: "DELETE",
        })
      ).status,
    ).toBe(204);

    expect(discovery.follow).toHaveBeenCalledWith("pat", FOLLOW);
    expect(discovery.unfollow).toHaveBeenCalledWith("pat", "series", "S1");
    expect(discovery.hide).toHaveBeenCalledWith("pat", hidden);
    expect(discovery.unhide).toHaveBeenCalledWith("pat", "genre", "romance");
  });

  it("turns away anybody not signed in", async () => {
    const app = aServer(someDiscovery());
    const asked: [string, RequestInit][] = [
      ["/api/books/discover", {}],
      ["/api/books/discover/request-key?title=x", {}],
      ["/api/books/discover/preferences", {}],
      ["/api/books/discover/follows", sending("PUT", FOLLOW, false)],
      ["/api/books/discover/follows/series/S1", { method: "DELETE" }],
      ["/api/books/discover/hidden", sending("PUT", { kind: "genre", key: "x", name: "X" }, false)],
      ["/api/books/discover/hidden/genre/x", { method: "DELETE" }],
    ];

    for (const [path, init] of asked) {
      expect((await app.request(path, init)).status).toBe(401);
    }
  });

  it("serves nothing where discovery is not set up", async () => {
    expect((await aServer(undefined).request("/api/books/discover", AS_PAT)).status).toBe(404);
  });
});
