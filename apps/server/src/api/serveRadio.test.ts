import { OpenAPIHono } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";
import { serveRadio } from "@ValenceServer/api/serveRadio";
import type { RadioStation } from "@ValenceContracts/schemas/RadioStation";
import type { RadioIcon } from "@ValenceServer/radio/RadioStore";
import type { RadioOptions } from "@ValenceServer/radio/RadioOptions";
import type { ScreenTimeClock } from "@ValenceServer/screenTime/createScreenTimeClock";

const aStation = (key: string, more: Partial<RadioStation> = {}): RadioStation => ({
  key,
  name: key,
  streamUrl: `https://example.test/${key}`,
  logoUrl: null,
  defaultLogoUrl: null,
  iconScope: null,
  country: null,
  tags: [],
  codec: null,
  bitrate: null,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
  ...more,
});

const someRadio = (kept: RadioStation[] = []) => {
  const radio = {
    store: {
      list: vi.fn(() => Promise.resolve(kept)),
      keep: vi.fn(() => Promise.resolve()),
      forget: vi.fn(() => Promise.resolve()),
      iconsFor: vi.fn(() => Promise.resolve(new Map<string, RadioIcon>())),
      setIcon: vi.fn(() => Promise.resolve<string | null>(null)),
      dropIcon: vi.fn(() => Promise.resolve<string | null>(null)),
    },
    relay: {
      open: vi.fn((url: string) =>
        Promise.resolve(url.includes("live") ? new Response("sound", { status: 200 }) : null),
      ),
      nowPlaying: vi.fn(() => "Artist - Song"),
    },
    search: vi.fn(() => Promise.resolve([aStation("b"), aStation("z")])),
    browse: vi.fn(() => Promise.resolve({ tags: ["jazz"], countries: [] })),
    iconDirectory: "/radio-icons",
  } satisfies RadioOptions;

  return radio;
};

const aServer = (radio: RadioOptions | undefined) => {
  const app = new OpenAPIHono();

  serveRadio(app, { radio, readProfileId: (headers) => Promise.resolve(headers.get("x-profile")) });

  return app;
};

const AS_PAT = { headers: { "x-profile": "pat" } };

const sending = (method: string, body: object) => ({
  method,
  headers: { "x-profile": "pat", "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("serveRadio", () => {
  it("lists a profile’s favourites by name, what it played lately newest first, and its own", async () => {
    const app = aServer(
      someRadio([
        aStation("zed", { isFavourite: true }),
        aStation("abe", { isFavourite: true, playedAt: "2026-12-01T00:00:00.000Z" }),
        aStation("new", { playedAt: "2026-12-03T00:00:00.000Z" }),
        aStation("own", { isOwn: true }),
      ]),
    );
    const mine = await (await app.request("/api/radio/mine", AS_PAT)).json();

    expect(mine).toMatchObject({
      favourites: [{ key: "abe" }, { key: "zed" }],
      recent: [{ key: "new" }, { key: "abe" }],
      own: [{ key: "own" }],
    });
  });

  it("searches the directory a page at a time, marking the favourites", async () => {
    const radio = someRadio([aStation("z", { isFavourite: true })]);
    const app = aServer(radio);
    const found = await (
      await app.request("/api/radio/stations?query=jazz&country=GB&tag=smooth&page=2", AS_PAT)
    ).json();

    expect(radio.search).toHaveBeenCalledWith({
      order: "clickcount",
      limit: 40,
      offset: 40,
      name: "jazz",
      countryCode: "GB",
      tag: "smooth",
    });
    expect(found).toMatchObject({
      stations: [
        { key: "b", isFavourite: false },
        { key: "z", isFavourite: true },
      ],
    });

    await app.request("/api/radio/stations", AS_PAT);

    expect(radio.search).toHaveBeenLastCalledWith({ order: "clickcount", limit: 40, offset: 0 });
  });

  it("reads the directory’s tags and countries, and what a station is playing", async () => {
    const app = aServer(someRadio());

    expect(await (await app.request("/api/radio/browse", AS_PAT)).json()).toEqual({
      tags: ["jazz"],
      countries: [],
    });
    expect(
      await (await app.request("/api/radio/now?url=https://example.test/s", AS_PAT)).json(),
    ).toEqual({ title: "Artist - Song" });
  });

  it("keeps favourites, what was played, and forgets a station", async () => {
    const radio = someRadio();
    const app = aServer(radio);
    const station = aStation("s");

    expect(
      (await app.request("/api/radio/favourites", sending("PUT", { station, isFavourite: true })))
        .status,
    ).toBe(204);
    expect((await app.request("/api/radio/played", sending("POST", station))).status).toBe(204);
    expect(
      (await app.request("/api/radio/stations/s", { ...AS_PAT, method: "DELETE" })).status,
    ).toBe(204);

    expect(radio.store.keep).toHaveBeenNthCalledWith(1, "pat", station, { isFavourite: true });
    expect(radio.store.keep).toHaveBeenNthCalledWith(2, "pat", station, { isPlayed: true });
    expect(radio.store.forget).toHaveBeenCalledWith("pat", "s");
  });

  it("adds a station of a profile’s own, and imports a playlist of them, each a favourite", async () => {
    const radio = someRadio();
    const app = aServer(radio);
    const added = await app.request(
      "/api/radio/own",
      sending("POST", { name: "Mine", streamUrl: "https://example.test/mine" }),
    );

    expect(added.status).toBe(201);
    expect(await added.json()).toMatchObject({
      name: "Mine",
      logoUrl: null,
      defaultLogoUrl: null,
      iconScope: null,
      tags: [],
      isFavourite: true,
      isOwn: true,
    });

    const imported = await app.request(
      "/api/radio/own/import",
      sending("POST", { text: "#EXTM3U\n#EXTINF:-1,One\nhttps://example.test/one\n" }),
    );

    expect(await imported.json()).toMatchObject({ stations: [{ name: "One", isOwn: true }] });
    expect(radio.store.keep).toHaveBeenCalledTimes(2);
  });

  it("relays a station’s sound, and refuses one it cannot play", async () => {
    const app = aServer(someRadio());

    expect(
      (await app.request("/api/radio/stream?url=https://example.test/live", AS_PAT)).status,
    ).toBe(200);
    expect(
      (await app.request("/api/radio/stream?url=https://example.test/dead", AS_PAT)).status,
    ).toBe(502);
    expect((await app.request("/api/radio/stream?url=nonsense", AS_PAT)).status).toBe(400);
  });

  it("starts no station for a profile whose screen time is up or whose bedtime it is", async () => {
    const radio = someRadio();
    const app = new OpenAPIHono();
    const mayStart = vi.fn<ScreenTimeClock["mayStart"]>((profileId) =>
      Promise.resolve(profileId === "kid" ? "up" : null),
    );

    serveRadio(app, {
      radio,
      readProfileId: (headers) => Promise.resolve(headers.get("x-profile")),
      screenTimeClock: { mayStart },
    });

    const kept = await app.request("/api/radio/stream?url=https://example.test/live", {
      headers: { "x-profile": "kid" },
    });

    expect(kept.status).toBe(403);
    await expect(kept.json()).resolves.toMatchObject({
      code: "error.playback.screenTimeIsUpForToday",
    });
    expect(radio.relay.open).not.toHaveBeenCalled();
    expect(mayStart).toHaveBeenCalledWith("kid", null, "music", "https://example.test/live");
    expect(
      (await app.request("/api/radio/stream?url=https://example.test/live", AS_PAT)).status,
    ).toBe(200);
  });

  it("turns away anybody not signed in", async () => {
    const app = aServer(someRadio());
    const station = aStation("s");
    const asked: [string, RequestInit][] = [
      ["/api/radio/mine", {}],
      ["/api/radio/stations", {}],
      ["/api/radio/browse", {}],
      ["/api/radio/now?url=https://example.test/s", {}],
      ["/api/radio/stream?url=https://example.test/s", {}],
      ["/api/radio/stations/s", { method: "DELETE" }],
      [
        "/api/radio/favourites",
        {
          ...sending("PUT", { station, isFavourite: true }),
          headers: { "content-type": "application/json" },
        },
      ],
      [
        "/api/radio/played",
        { ...sending("POST", station), headers: { "content-type": "application/json" } },
      ],
      [
        "/api/radio/own",
        {
          ...sending("POST", { name: "a", streamUrl: "https://example.test/a" }),
          headers: { "content-type": "application/json" },
        },
      ],
      [
        "/api/radio/own/import",
        { ...sending("POST", { text: "x" }), headers: { "content-type": "application/json" } },
      ],
    ];

    for (const [path, init] of asked) {
      expect((await app.request(path, init)).status).toBe(401);
    }
  });

  it("serves nothing where the radio is not set up", async () => {
    expect((await aServer(undefined).request("/api/radio/mine", AS_PAT)).status).toBe(404);
  });

  it("draws the icon chosen for a station in place of its logo, keeping the logo it came with", async () => {
    const radio = someRadio([aStation("abe", { isFavourite: true })]);

    radio.store.iconsFor.mockResolvedValueOnce(
      new Map([
        ["abe", { scope: "mine" as const, url: "https://example.com/big.png", pictureName: null }],
      ]),
    );

    const mine = await (await aServer(radio).request("/api/radio/mine", AS_PAT)).json();

    expect(mine).toMatchObject({
      favourites: [{ key: "abe", logoUrl: "https://example.com/big.png", iconScope: "mine" }],
    });
  });

  it("gives a station an icon for the profile asking, but for everyone only from an administrator", async () => {
    const radio = someRadio();
    const app = new OpenAPIHono();

    serveRadio(app, {
      radio,
      readProfileId: (headers) => Promise.resolve(headers.get("x-profile")),
      requires: (headers) => Promise.resolve(headers.get("x-admin") === "yes"),
    });

    const give = (scope: string, admin: string) =>
      app.request("/api/radio/stations/abe/icon-address", {
        method: "PUT",
        headers: { "x-profile": "pat", "x-admin": admin, "content-type": "application/json" },
        body: JSON.stringify({ url: "https://example.com/big.png", scope }),
      });

    expect((await give("mine", "no")).status).toBe(204);
    expect((await give("everyone", "no")).status).toBe(403);
    expect((await give("everyone", "yes")).status).toBe(204);
    expect(radio.store.setIcon).toHaveBeenNthCalledWith(1, "pat", "abe", {
      url: "https://example.com/big.png",
    });
    expect(radio.store.setIcon).toHaveBeenNthCalledWith(2, null, "abe", {
      url: "https://example.com/big.png",
    });
  });
});
