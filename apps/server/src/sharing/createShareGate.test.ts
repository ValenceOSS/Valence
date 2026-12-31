import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { createShareGate, SHARE_COOKIE } from "@ValenceServer/sharing/createShareGate";
import type { ResolvedShare, ShareService } from "@ValenceServer/sharing/ShareService";

const A_SHARE: ResolvedShare = {
  id: "share-1",
  createdBy: "account-1",
  createdByName: "Dan",
  kind: "item",
  mediaId: "film-1",
  seriesId: null,
  bookId: null,
  title: "Arrival",
  expiresAt: null,
  viewCap: null,
  views: 0,
  revokedAt: null,
};

const gatedApp = (options: {
  share?: ResolvedShare | null;
  hasJoined?: boolean;
  admits?: boolean;
  claimedBy?: string[];
  item?: { id: string; seriesId: string | null } | null;
  creatorShares?: boolean;
  creatorReaches?: boolean;
  creatorReachesBook?: boolean;
  secure?: boolean;
}) => {
  const shares = {
    create: () => Promise.resolve(null),
    list: () => Promise.resolve([]),
    listEverybody: () => Promise.resolve([]),
    revoke: () => Promise.resolve(false),
    revokeAnybody: () => Promise.resolve(null),
    resolve: () => Promise.resolve(options.share === undefined ? A_SHARE : options.share),
    join: () => Promise.resolve(options.admits ?? true),
    hasJoined: () => Promise.resolve(options.hasJoined ?? false),
  } satisfies ShareService;

  const app = new Hono();

  app.use(
    "*",
    createShareGate({
      shares,
      sessions: {
        claim: () => {},
        isClaimedBy: (_sessionId, shareId) => (options.claimedBy ?? []).includes(shareId),
        release: () => {},
      },
      isCookieSecure: () => Promise.resolve(options.secure ?? false),
      itemOf: () =>
        Promise.resolve(
          options.item === undefined ? { id: "film-1", seriesId: null } : options.item,
        ),
      creator: {
        stillShares: () => Promise.resolve(options.creatorShares ?? true),
        reaches: () => Promise.resolve(options.creatorReaches ?? true),
        reachesBook: () => Promise.resolve(options.creatorReachesBook ?? true),
      },
    }),
  );

  app.all("*", (context) => context.json({ reached: true }, 200));

  return app;
};

const holding = (token: string | null) => ({
  headers: token === null ? {} : { cookie: `${SHARE_COOKIE}=${token}` },
});

describe("createShareGate", () => {
  it("marks the cookie that admits a guest secure where the server’s cookies are", async () => {
    const share = { ...A_SHARE, viewCap: 3 };
    const secure = await gatedApp({ share, secure: true }).request("/api/health", holding("abc"));
    const plain = await gatedApp({ share, secure: false }).request("/api/health", holding("abc"));

    expect(secure.headers.get("set-cookie")).toContain("Secure");
    expect(plain.headers.get("set-cookie")).not.toContain("Secure");
  });

  it("refuses somebody holding no link at all", async () => {
    const response = await gatedApp({}).request("/api/health", holding(null));

    expect(response.status).toBe(401);
  });

  it("refuses an empty link rather than looking it up", async () => {
    const response = await gatedApp({}).request("/api/health", holding(""));

    expect(response.status).toBe(401);
  });

  it("says a link that resolves to nothing does not work", async () => {
    const response = await gatedApp({ share: null }).request("/api/health", holding("abc"));

    expect(response.status).toBe(404);
  });

  it("says a withdrawn link no longer works, and why", async () => {
    const response = await gatedApp({
      share: { ...A_SHARE, revokedAt: new Date("2026-01-01T00:00:00.000Z") },
    }).request("/api/health", holding("abc"));

    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({ ended: "withdrawn" });
  });

  it("says an expired link no longer works", async () => {
    const response = await gatedApp({
      share: { ...A_SHARE, expiresAt: new Date("2020-01-01T00:00:00.000Z") },
    }).request("/api/health", holding("abc"));

    expect(response.status).toBe(410);
  });

  it("lets a guest reach what is open to them", async () => {
    const response = await gatedApp({}).request("/api/health", holding("abc"));

    expect(response.status).toBe(200);
  });

  it("lets in a guest of a capped link, and gives them the cookie that counts them once", async () => {
    const response = await gatedApp({ share: { ...A_SHARE, viewCap: 1 } }).request(
      "/api/health",
      holding("abc"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("valence_share_joiner=");
  });

  it("refuses a guest of a capped link that has no room left, whichever route they call", async () => {
    const response = await gatedApp({
      share: { ...A_SHARE, viewCap: 1, views: 1 },
      admits: false,
    }).request("/api/health", holding("abc"));

    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({ ended: "spent" });
  });

  it("does not count a guest of an uncapped link", async () => {
    const response = await gatedApp({}).request("/api/health", holding("abc"));

    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("refuses a route nobody opened to a share", async () => {
    const response = await gatedApp({}).request("/api/admin/shares", holding("abc"));

    expect(response.status).toBe(403);
  });

  it("refuses a session this link did not start", async () => {
    const response = await gatedApp({ claimedBy: ["another-share"] }).request(
      "/api/playback/session/direct-film-1/index.m3u8",
      holding("abc"),
    );

    expect(response.status).toBe(403);
  });

  it("lets through a session this link did start", async () => {
    const response = await gatedApp({ claimedBy: ["share-1"] }).request(
      "/api/playback/session/direct-film-1/index.m3u8",
      holding("abc"),
    );

    expect(response.status).toBe(200);
  });

  it("lets through a session another link started as well as this one", async () => {
    const response = await gatedApp({ claimedBy: ["another-share", "share-1"] }).request(
      "/api/playback/session/direct-film-1/index.m3u8",
      holding("abc"),
    );

    expect(response.status).toBe(200);
  });

  it("says a link no longer works once its creator may no longer share", async () => {
    const response = await gatedApp({ creatorShares: false }).request(
      "/api/media/3f2504e0-4f89-41d3-9a0c-0305e82c3301",
      holding("abc"),
    );

    expect(response.status).toBe(410);
  });

  it("refuses an item its creator can no longer reach", async () => {
    expect(
      (
        await gatedApp({}).request(
          "/api/media/3f2504e0-4f89-41d3-9a0c-0305e82c3301",
          holding("abc"),
        )
      ).status,
    ).toBe(200);

    const response = await gatedApp({ creatorReaches: false }).request(
      "/api/media/3f2504e0-4f89-41d3-9a0c-0305e82c3301",
      holding("abc"),
    );

    expect(response.status).toBe(403);
  });

  it("refuses an item the link does not cover", async () => {
    const response = await gatedApp({ item: { id: "other", seriesId: null } }).request(
      "/api/media/other",
      holding("abc"),
    );

    expect(response.status).toBe(403);
  });

  it("refuses an item nobody holds", async () => {
    const response = await gatedApp({ item: null }).request("/api/media/other", holding("abc"));

    expect(response.status).toBe(403);
  });

  it("lets a guest read the book that was shared", async () => {
    const book = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0001";
    const response = await gatedApp({
      share: { ...A_SHARE, kind: "book", mediaId: null, bookId: book },
    }).request(`/api/books/${book}/cover`, holding("token"));

    expect(response.status).toBe(200);
  });

  it("refuses the book that was shared once its creator can no longer reach it", async () => {
    const book = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0001";
    const response = await gatedApp({
      share: { ...A_SHARE, kind: "book", mediaId: null, bookId: book },
      creatorReachesBook: false,
    }).request(`/api/books/${book}/cover`, holding("token"));

    expect(response.status).toBe(403);
  });

  it("refuses a guest a book other than the one shared", async () => {
    const response = await gatedApp({
      share: { ...A_SHARE, kind: "book", mediaId: null, bookId: "some-other-book" },
    }).request("/api/books/6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0001", holding("token"));

    expect(response.status).toBe(403);
  });

  it("refuses a guest holding a film link any book at all", async () => {
    const response = await gatedApp({}).request(
      "/api/books/6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0001",
      holding("token"),
    );

    expect(response.status).toBe(403);
  });
});
