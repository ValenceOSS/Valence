import { describe, expect, it, vi } from "vitest";
import { createServer } from "node:http";
import { createMusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { WebFetch } from "@ValenceServer/music/web/createMusicWeb";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";

const PUBLIC = () => Promise.resolve(["93.184.216.34"]);

const answering =
  (...answers: Response[]): WebFetch =>
  () =>
    Promise.resolve(answers.shift() ?? new Response(null, { status: 404 }));

describe("createMusicWeb", () => {
  it("says who is asking", async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({ ok: true })));
    const web = createMusicWeb({ userAgent: "Valence/1.0", spacingMs: {}, fetchImpl });

    await web.json("https://musicbrainz.org/ws/2/x");

    expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://musicbrainz.org/ws/2/x");
    expect(fetchImpl.mock.calls[0]?.[1].headers).toEqual({
      "user-agent": "Valence/1.0",
      accept: "application/json",
    });
    expect(fetchImpl.mock.calls[0]?.[1].signal).toBeInstanceOf(AbortSignal);
  });

  it("reads JSON and pictures", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: answering(Response.json({ a: 1 }), new Response(new Uint8Array([1, 2, 3]))),
      resolve: PUBLIC,
    });

    expect(await web.json("https://a.test/")).toEqual({ a: 1 });
    expect(await web.bytes("https://a.test/")).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("sends a query as JSON and reads the answer", async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({ data: 1 })));
    const web = createMusicWeb({ userAgent: "x", spacingMs: {}, fetchImpl });

    expect(await web.post("https://graphql.test/", { query: "q" })).toEqual({ data: 1 });
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: '{"query":"q"}',
      headers: { "content-type": "application/json", accept: "application/json" },
    });
  });

  it("answers nothing for a refusal or a site it cannot reach", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      resolve: PUBLIC,
      fetchImpl: async (url) =>
        url.includes("down")
          ? Promise.reject(new Error("down"))
          : new Response(null, { status: 404 }),
    });

    expect(await web.json("https://a.test/missing")).toBeNull();
    expect(await web.bytes("https://down.test/")).toBeNull();
  });

  it("counts a site it cannot reach or that is failing, but not one that has nothing", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: async (url) =>
        url.includes("down")
          ? Promise.reject(new Error("down"))
          : new Response(null, { status: url.includes("broken") ? 500 : 404 }),
      wait: () => Promise.resolve(),
    });

    await web.json("https://a.test/missing");

    expect(web.failures?.()).toBe(0);

    await web.json("https://down.test/");
    await web.json("https://broken.test/");

    expect(web.failures?.()).toBe(2);
  });

  it("says, for one ask, when the site could not be reached rather than refused or had nothing", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: async (url) =>
        url.includes("down")
          ? Promise.reject(new Error("down"))
          : url.includes("busy")
            ? new Response(null, { status: 503 })
            : url.includes("long")
              ? new Response(null, { status: 414 })
              : Response.json({ found: [] }),
      wait: () => Promise.resolve(),
    });

    expect(await web.reachJson?.("https://down.test/")).toBeUndefined();
    expect(await web.reachJson?.("https://busy.test/")).toBeUndefined();
    expect(await web.reachJson?.("https://a.test/long")).toBeNull();
    expect(await web.reachJson?.("https://a.test/")).toEqual({ found: [] });
  });

  it("counts a site that stayed busy however often it was asked again", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: () => Promise.resolve(new Response(null, { status: 503 })),
      wait: () => Promise.resolve(),
    });

    await web.json("https://a.test/");

    expect(web.failures?.()).toBe(1);
  });

  it("spaces requests to one site as far apart as it asks", async () => {
    let clock = 0;
    const waited: number[] = [];
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: { "musicbrainz.org": 1000 },
      fetchImpl: () => Promise.resolve(Response.json({})),
      now: () => clock,
      wait: (ms) => {
        waited.push(ms);
        clock += ms;

        return Promise.resolve();
      },
    });

    await Promise.all([
      web.json("https://musicbrainz.org/a"),
      web.json("https://musicbrainz.org/b"),
    ]);

    expect(waited).toEqual([1000]);
  });

  it("gives a busy site a moment and asks again", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: answering(new Response(null, { status: 503 }), Response.json({ at: "last" })),
      wait: () => Promise.resolve(),
    });

    expect(await web.json("https://a.test/")).toEqual({ at: "last" });
  });

  it("waits as long as a busy site asks before asking again, up to fifteen seconds", async () => {
    const waited: number[] = [];
    let clock = 0;
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: answering(
        new Response(null, { status: 503, headers: { "retry-after": "6" } }),
        new Response(null, { status: 429, headers: { "retry-after": "600" } }),
        Response.json({ at: "last" }),
      ),
      now: () => clock,
      wait: (ms) => {
        waited.push(ms);
        clock += ms;

        return Promise.resolve();
      },
    });

    expect(await web.json("https://a.test/")).toEqual({ at: "last" });
    expect(waited.filter((ms) => ms >= 2000)).toEqual([6000, 15_000]);
  });

  it("tells of a page’s lookup that waited three seconds for its turn, and of others after twenty", async () => {
    let clock = 0;
    const told: string[] = [];
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      now: () => clock,
      fetchImpl: async () => {
        clock += 4000;

        return Promise.resolve(Response.json({}));
      },
      onLongWait: (host, waitedMs, ahead, level) => {
        told.push(`${host} ${level} ${waitedMs.toString()} ${ahead.toString()}`);
      },
    });

    const urgent = web.urgent ?? web;

    await Promise.all([
      web.json("https://a.test/1"),
      web.json("https://a.test/2"),
      urgent.json("https://a.test/3"),
    ]);

    expect(told).toEqual(["a.test urgent 4000 1"]);
  });

  it("gives up on a site that does not answer", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      timeoutMs: 10,
      fetchImpl: async (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal.addEventListener("abort", () => {
            reject(new Error("timed out"));
          });
        }),
    });

    expect(await web.bytes("https://slow.test/")).toBeNull();
  });

  it.each([
    ["unreachable", () => Promise.reject(new Error("offline"))],
    ["faulty", () => Promise.resolve(new Response(null, { status: 500 }))],
    ["rateLimited", () => Promise.resolve(new Response(null, { status: 429 }))],
    ["keyRefused", () => Promise.resolve(new Response(null, { status: 401 }))],
    ["refused", () => Promise.resolve(new Response(null, { status: 403 }))],
  ] as const)("reports a site that is %s, naming it", async (reason, fetchImpl) => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl,
      wait: () => Promise.resolve(),
    });

    const { value, trouble } = await troubleWatch.during(() =>
      web.json("https://musicbrainz.org/ws/2/x"),
    );

    expect(value).toBeNull();
    expect(trouble).toEqual({ source: "MusicBrainz", reason });
  });

  it("asks again as soon as MusicBrainz says where it is busy for everybody, and a few times more", async () => {
    const waited: number[] = [];
    let clock = 0;
    const busy = () =>
      new Response(null, {
        status: 503,
        headers: { "retry-after": "1", "x-ratelimit-zone": "global" },
      });
    const fetchImpl = vi.fn<WebFetch>(
      answering(busy(), busy(), busy(), busy(), Response.json({ found: true })),
    );
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: { "musicbrainz.org": 0 },
      fetchImpl,
      now: () => clock,
      wait: (ms) => {
        waited.push(ms);
        clock += ms;

        return Promise.resolve();
      },
    });

    expect(await web.json("https://musicbrainz.org/ws/2/x")).toEqual({ found: true });
    expect(fetchImpl).toHaveBeenCalledTimes(5);
    expect(waited).toEqual([1000, 1000, 1000, 1000]);
  });

  it("asks again as soon as MusicBrainz says where the search everybody shares is busy", async () => {
    const waited: number[] = [];
    let clock = 0;
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: { "musicbrainz.org": 0 },
      fetchImpl: answering(
        new Response(null, {
          status: 503,
          headers: { "retry-after": "1", "x-ratelimit-zone": "search" },
        }),
        Response.json({ found: true }),
      ),
      now: () => clock,
      wait: (ms) => {
        waited.push(ms);
        clock += ms;

        return Promise.resolve();
      },
    });

    expect(await web.json("https://musicbrainz.org/ws/2/release-group/?query=x")).toEqual({
      found: true,
    });
    expect(waited).toEqual([1000]);
  });

  it("backs off further each time where MusicBrainz is busy with this server alone, not after the last try", async () => {
    const waited: number[] = [];
    let clock = 0;
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: { "musicbrainz.org": 0 },
      fetchImpl: () =>
        Promise.resolve(new Response(null, { status: 503, headers: { "retry-after": "1" } })),
      now: () => clock,
      wait: (ms) => {
        waited.push(ms);
        clock += ms;

        return Promise.resolve();
      },
    });

    await web.json("https://musicbrainz.org/ws/2/x");

    expect(waited).toEqual([2000, 4000]);
  });

  it("reports MusicBrainz staying busy as rate limiting, which is what its 503 means", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: () => Promise.resolve(new Response(null, { status: 503 })),
      wait: () => Promise.resolve(),
    });

    const { trouble } = await troubleWatch.during(() => web.json("https://musicbrainz.org/ws/2/x"));

    expect(trouble).toEqual({ source: "MusicBrainz", reason: "rateLimited" });
  });

  it("reports an answer cut off before its end as a fault, so nothing keeps it as having nothing", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: () => Promise.resolve(new Response('{"title":"cut', { status: 200 })),
    });

    const { value, trouble } = await troubleWatch.during(() =>
      web.json("https://musicbrainz.org/ws/2/x"),
    );

    expect(value).toBeNull();
    expect(trouble).toEqual({ source: "MusicBrainz", reason: "faulty" });
    expect(web.failures?.()).toBe(1);
  });

  it("lets the newest urgent ask go first, so a page just opened is not held behind one left", async () => {
    const asked: string[] = [];
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      wait: () => Promise.resolve(),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({});
      },
    });
    const urgent = web.urgent ?? web;

    const all = Promise.all([
      urgent.json("https://musicbrainz.org/first"),
      web.json("https://musicbrainz.org/background"),
      urgent.json("https://musicbrainz.org/left"),
      urgent.json("https://musicbrainz.org/opened"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await all;

    expect(asked).toEqual(["/first", "/opened", "/left", "/background"]);
  });

  it("moves a picture lookup asked for again to the front of the pictures, though it was queued first", async () => {
    const asked: string[] = [];
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      wait: () => Promise.resolve(),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({});
      },
    });
    const soon = web.soon ?? web;

    const all = Promise.all([
      soon.json("https://itunes.apple.com/first"),
      web.json("https://itunes.apple.com/kendrick"),
      soon.json("https://itunes.apple.com/dance-1"),
      soon.json("https://itunes.apple.com/dance-2"),
      soon.json("https://itunes.apple.com/kendrick"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await all;

    expect(asked).toEqual(["/first", "/kendrick", "/dance-2", "/dance-1"]);
  });

  it("brings what followed work asked for to the front of the pictures when somebody hurries it", async () => {
    const asked: string[] = [];
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      wait: () => Promise.resolve(),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({});
      },
    });
    const soon = web.soon ?? web;
    const first = soon.json("https://music.apple.com/first");
    const warming = web.tracked?.(async () => web.text("https://music.apple.com/warmed"));
    const others = [
      soon.json("https://music.apple.com/later-1"),
      soon.json("https://music.apple.com/later-2"),
    ];

    await new Promise((resolve) => setTimeout(resolve, 0));
    warming?.hurry();
    release();
    await Promise.all([first, warming?.answer, ...others]);

    expect(asked).toEqual(["/first", "/warmed", "/later-2", "/later-1"]);
  });

  it("chooses what to ask next only once a site may be asked again, so a page arriving in the gap goes first", async () => {
    const asked: string[] = [];
    const rests: (() => void)[] = [];
    let clock = 0;
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: { "itunes.apple.com": 3000 },
      now: () => clock,
      wait: async (ms) =>
        new Promise<void>((done) => {
          rests.push(() => {
            clock += ms;
            done();
          });
        }),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        return Promise.resolve(Response.json({}));
      },
    });

    await web.json("https://itunes.apple.com/first");

    const idle = (web.idle ?? web).json("https://itunes.apple.com/ahead");
    const page = (web.urgent ?? web).json("https://itunes.apple.com/page");

    while (asked.length < 3) {
      rests.shift()?.();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    await Promise.all([idle, page]);

    expect(asked).toEqual(["/first", "/page", "/ahead"]);
  });

  it("asks once for the same JSON asked for twice at once, and tells both askers of its trouble", async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(new Response(null, { status: 500 })));
    const web = createMusicWeb({ userAgent: "x", spacingMs: {}, fetchImpl });

    const [one, other] = await Promise.all([
      troubleWatch.during(() => web.json("https://itunes.apple.com/lookup?id=1")),
      troubleWatch.during(() => (web.urgent ?? web).json("https://itunes.apple.com/lookup?id=1")),
    ]);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(one.trouble?.reason).toBe("faulty");
    expect(other.trouble?.reason).toBe("faulty");
  });

  it("takes Deezer saying it is over its quota as trouble, and its having no such thing as an answer", async () => {
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: answering(
        Response.json({ error: { type: "Exception", message: "Quota limit exceeded", code: 4 } }),
        Response.json({ error: { type: "DataException", message: "no data", code: 800 } }),
      ),
    });

    const over = await troubleWatch.during(() => web.json("https://api.deezer.com/album/1"));
    const none = await troubleWatch.during(() => web.json("https://api.deezer.com/album/2"));

    expect(over).toMatchObject({ value: null, trouble: { reason: "rateLimited" } });
    expect(none.trouble).toBeNull();
    expect(none.value).toMatchObject({ error: { code: 800 } });
  });

  it("makes a queued lookup urgent once somebody is waiting on it", async () => {
    const asked: string[] = [];
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      wait: () => Promise.resolve(),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({ url });
      },
    });

    const all = Promise.all([
      web.json("https://musicbrainz.org/first"),
      web.json("https://musicbrainz.org/scan"),
      web.json("https://musicbrainz.org/page"),
      (web.urgent ?? web).json("https://musicbrainz.org/page"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    const [, , background, urgent] = await all;

    expect(asked).toEqual(["/first", "/page", "/scan"]);
    expect(background).toEqual(urgent);
  });

  it("makes a lookup somebody joins as new as their asking, so it goes before older urgent ones", async () => {
    const asked: string[] = [];
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      wait: () => Promise.resolve(),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({});
      },
    });
    const urgent = web.urgent ?? web;

    const all = Promise.all([
      urgent.json("https://musicbrainz.org/first"),
      urgent.json("https://musicbrainz.org/opened"),
      urgent.json("https://musicbrainz.org/hovered"),
      urgent.json("https://musicbrainz.org/opened"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await all;

    expect(asked).toEqual(["/first", "/opened", "/hovered"]);
  });

  it("lets an urgent lookup that has waited five seconds go before newer ones, and says it waited", async () => {
    const asked: string[] = [];
    const waits: [string, number, number][] = [];
    let clock = 0;
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: { "music.apple.com": 0 },
      now: () => clock,
      wait: () => Promise.resolve(),
      onLongWait: (host, waitedMs, ahead) => {
        waits.push([host, waitedMs, ahead]);
      },
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({});
      },
    });
    const urgent = web.urgent ?? web;

    const all = Promise.all([
      urgent.json("https://music.apple.com/first"),
      urgent.json("https://music.apple.com/page"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    clock = 25_000;
    const newer = Promise.all([
      urgent.json("https://music.apple.com/newer-1"),
      urgent.json("https://music.apple.com/newer-2"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await Promise.all([all, newer]);

    expect(asked).toEqual(["/first", "/page", "/newer-2", "/newer-1"]);
    expect(waits).toEqual([["music.apple.com", 25_000, 0]]);
  });

  it("lets pictures through after what somebody is waiting on and before the background, newest first", async () => {
    const asked: string[] = [];
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      wait: () => Promise.resolve(),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({});
      },
    });

    const all = Promise.all([
      web.json("https://itunes.apple.com/first"),
      web.json("https://itunes.apple.com/scan"),
      (web.soon ?? web).json("https://itunes.apple.com/picture-1"),
      (web.soon ?? web).json("https://itunes.apple.com/picture-2"),
      (web.urgent ?? web).json("https://itunes.apple.com/album-page"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await all;

    expect(asked).toEqual(["/first", "/album-page", "/picture-2", "/picture-1", "/scan"]);
  });

  it("lets what nobody is waiting on through only when nothing else is waiting", async () => {
    const asked: string[] = [];
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      wait: () => Promise.resolve(),
      fetchImpl: async (url) => {
        asked.push(new URL(url).pathname);

        if (url.endsWith("/first")) {
          await held;
        }

        return Response.json({});
      },
    });

    const all = Promise.all([
      web.json("https://musicbrainz.org/first"),
      (web.idle ?? web).json("https://musicbrainz.org/ahead"),
      web.json("https://musicbrainz.org/scan"),
      (web.idle ?? web).json("https://musicbrainz.org/wanted"),
      (web.urgent ?? web).json("https://musicbrainz.org/page"),
      web.json("https://musicbrainz.org/wanted"),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await all;

    expect(asked).toEqual(["/first", "/page", "/scan", "/wanted", "/ahead"]);
  });

  it("asks again for JSON asked for after the first answer came back", async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({})));
    const web = createMusicWeb({ userAgent: "x", spacingMs: {}, fetchImpl });

    await web.json("https://itunes.apple.com/lookup?id=1");
    await web.json("https://itunes.apple.com/lookup?id=1");

    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("reports nothing for a site that only has nothing", async () => {
    const web = createMusicWeb({ userAgent: "x", spacingMs: {}, fetchImpl: answering() });

    const { trouble } = await troubleWatch.during(() => web.json("https://musicbrainz.org/ws/2/x"));

    expect(trouble).toBeNull();
  });

  it("fetches no picture from an address that leads inside", async () => {
    const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(new Response(new Uint8Array([1]))));
    const web = createMusicWeb({ userAgent: "x", spacingMs: {}, fetchImpl, resolve: PUBLIC });

    expect(await web.bytes("http://127.0.0.1:8420/api/x")).toBeNull();
    expect(await web.bytes("https://internal.test/x")).not.toBeNull();
    expect(
      await createMusicWeb({
        userAgent: "x",
        spacingMs: {},
        fetchImpl,
        resolve: () => Promise.resolve(["10.0.0.5"]),
      }).bytes("https://rebinding.test/x"),
    ).toBeNull();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("checks every address a picture redirects to", async () => {
    const fetchImpl = vi.fn<WebFetch>(() =>
      Promise.resolve(
        new Response(null, { status: 302, headers: { location: "http://169.254.169.254/x" } }),
      ),
    );
    const web = createMusicWeb({ userAgent: "x", spacingMs: {}, fetchImpl, resolve: PUBLIC });

    expect(await web.bytes("https://cdn.test/x")).toBeNull();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("gives up on a picture larger than any picture is", async () => {
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array(8 * 1024 * 1024));
      },
    });
    const web = createMusicWeb({
      userAgent: "x",
      spacingMs: {},
      fetchImpl: answering(new Response(endless)),
      resolve: PUBLIC,
    });

    expect(await web.bytes("https://cdn.test/huge")).toBeNull();
  });

  it("connects a picture only to a public address, even where the name was checked as public", async () => {
    let reached = 0;
    const server = createServer((_request, response) => {
      reached += 1;
      response.end("picture");
    });

    await new Promise<void>((done) => {
      server.listen(0, "127.0.0.1", done);
    });

    try {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      const web = createMusicWeb({ userAgent: "x", spacingMs: {}, resolve: PUBLIC });

      expect(await web.bytes(`http://localhost:${port}/x`)).toBeNull();
      expect(reached).toBe(0);
    } finally {
      server.close();
    }
  });

  describe("with a MusicBrainz server of the admin’s own", () => {
    const MIRROR = "http://192.168.1.20:5000";

    const LOOKUP = "https://musicbrainz.org/ws/2/artist/a?fmt=json";

    const serving = (fallsBack: boolean) => () => Promise.resolve({ address: MIRROR, fallsBack });

    it("asks it instead of musicbrainz.org, without musicbrainz.org’s pace", async () => {
      const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({ id: "a" })));
      const wait = vi.fn(() => Promise.resolve());
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: { "musicbrainz.org": 1000 },
        fetchImpl,
        wait,
        musicBrainzServer: serving(true),
      });

      expect(await web.json(LOOKUP)).toEqual({ id: "a" });
      expect(await web.json("https://musicbrainz.org/ws/2/artist/b?fmt=json")).toEqual({ id: "a" });
      expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual([
        `${MIRROR}/ws/2/artist/a?fmt=json`,
        `${MIRROR}/ws/2/artist/b?fmt=json`,
      ]);
      expect(wait).not.toHaveBeenCalledWith(1000);
    });

    it("leaves lookups elsewhere where they were, without reading which server to ask", async () => {
      const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({})));
      const musicBrainzServer = vi.fn(() => Promise.reject(new Error("settings unreadable")));
      const web = createMusicWeb({ userAgent: "x", spacingMs: {}, fetchImpl, musicBrainzServer });

      expect(await web.json("https://api.deezer.com/artist/1")).toEqual({});
      expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://api.deezer.com/artist/1");
      expect(musicBrainzServer).not.toHaveBeenCalled();
    });

    it("asks musicbrainz.org where which server to ask cannot be read", async () => {
      const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(Response.json({ id: "a" })));
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: {},
        fetchImpl,
        musicBrainzServer: () => Promise.reject(new Error("settings unreadable")),
      });

      expect(await web.json(LOOKUP)).toEqual({ id: "a" });
      expect(fetchImpl.mock.calls[0]?.[0]).toBe(LOOKUP);
    });

    it("keeps musicbrainz.org’s pace where the server named is musicbrainz.org itself", async () => {
      let at = 0;
      const wait = vi.fn((ms: number) => {
        at += ms;

        return Promise.resolve();
      });
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: { "musicbrainz.org": 1000 },
        fetchImpl: () => Promise.resolve(Response.json({ id: "a" })),
        now: () => at,
        wait,
        musicBrainzServer: () =>
          Promise.resolve({ address: "https://musicbrainz.org", fallsBack: true }),
      });

      await web.json(LOOKUP);
      await web.json("https://musicbrainz.org/ws/2/artist/b?fmt=json");

      expect(wait).toHaveBeenCalledWith(1000);
    });

    it("says it refused a lookup, though musicbrainz.org may be asked where it cannot be reached", async () => {
      const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(new Response(null, { status: 403 })));
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: {},
        fetchImpl,
        musicBrainzServer: serving(true),
      });

      const { value, trouble } = await troubleWatch.during(() => web.json(LOOKUP));

      expect(value).toBeNull();
      expect(trouble).toEqual({ source: "MusicBrainz", reason: "refused" });
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    });

    it("takes its saying it has nothing as it stands", async () => {
      const fetchImpl = vi.fn<WebFetch>(() => Promise.resolve(new Response(null, { status: 404 })));
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: {},
        fetchImpl,
        musicBrainzServer: serving(true),
      });

      expect(await web.json(LOOKUP)).toBeNull();
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      expect(web.failures?.()).toBe(0);
    });

    it("asks musicbrainz.org where it cannot be reached, says so, and rests it for a minute", async () => {
      let at = 0;
      const fetchImpl = vi.fn<WebFetch>((url) =>
        url.startsWith(MIRROR)
          ? Promise.reject(new TypeError("refused"))
          : Promise.resolve(Response.json({ from: "musicbrainz.org" })),
      );
      const onMirrorHeard = vi.fn();
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: {},
        fetchImpl,
        now: () => at,
        wait: () => Promise.resolve(),
        musicBrainzServer: serving(true),
        onMirrorHeard,
      });

      const { value, trouble } = await troubleWatch.during(() => web.json(LOOKUP));

      expect(value).toEqual({ from: "musicbrainz.org" });
      expect(trouble).toBeNull();
      expect(onMirrorHeard).toHaveBeenCalledWith({ address: MIRROR, fallsBack: true }, false);

      at = 30_000;
      await web.json("https://musicbrainz.org/ws/2/artist/b?fmt=json");

      expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual([
        `${MIRROR}/ws/2/artist/a?fmt=json`,
        LOOKUP,
        "https://musicbrainz.org/ws/2/artist/b?fmt=json",
      ]);

      at = 61_000;
      await web.json("https://musicbrainz.org/ws/2/artist/c?fmt=json");

      expect(fetchImpl.mock.calls.at(-2)?.[0]).toBe(`${MIRROR}/ws/2/artist/c?fmt=json`);
      expect(onMirrorHeard).toHaveBeenCalledTimes(2);
    });

    it("says it answered once it does", async () => {
      const onMirrorHeard = vi.fn();
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: {},
        fetchImpl: () => Promise.resolve(Response.json({ id: "a" })),
        musicBrainzServer: serving(false),
        onMirrorHeard,
      });

      await web.json(LOOKUP);

      expect(onMirrorHeard).toHaveBeenCalledWith({ address: MIRROR, fallsBack: false }, true);
    });

    it("answers nothing, as MusicBrainz trouble, where it cannot be reached and musicbrainz.org may not be asked", async () => {
      const fetchImpl = vi.fn<WebFetch>(() => Promise.reject(new TypeError("refused")));
      const web = createMusicWeb({
        userAgent: "x",
        spacingMs: {},
        fetchImpl,
        musicBrainzServer: serving(false),
      });

      const { value, trouble } = await troubleWatch.during(() => web.json(LOOKUP));

      expect(value).toBeNull();
      expect(trouble).toEqual({ source: "MusicBrainz", reason: "unreachable" });
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      expect(web.failures?.()).toBe(1);
    });
  });
});
