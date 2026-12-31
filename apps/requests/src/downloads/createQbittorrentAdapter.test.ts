import { describe, expect, it } from "vitest";
import { aFakeClient } from "@ValenceRequests/testing/aFakeClient";
import { createQbittorrentAdapter } from "@ValenceRequests/downloads/createQbittorrentAdapter";
import type { FakeRequest } from "@ValenceRequests/testing/aFakeClient";
import type { ClientSettings } from "@ValenceRequests/downloads/DownloadClientAdapter";

const SETTINGS: ClientSettings = {
  name: "qBittorrent",
  url: "http://qbittorrent:8080/",
  username: "admin",
  password: "secret",
  apiKey: "",
  categories: ["valence"],
};

const HASH = "c12fe1c06bba254a9dc9f519b335aa7c1367a88a";

const MAGNET = `magnet:?xt=urn:btih:${HASH.toUpperCase()}&dn=Dune`;

/**
 * A qBittorrent login that hands out the cookie given.
 */
const loggingIn =
  (sid = "SID=abc") =>
  () =>
    new Response("Ok.", { headers: { "set-cookie": `${sid}; HttpOnly; path=/` } });

/**
 * Whether a request carried the session cookie.
 */
const hasCookie = (request: FakeRequest) => request.headers["cookie"] === "SID=abc";

/**
 * A form body read back as its fields.
 */
const formOf = (request: FakeRequest | undefined) =>
  new URLSearchParams(typeof request?.body === "string" ? request.body : "");

describe("createQbittorrentAdapter", () => {
  it("logs in, then asks with the cookie it was given", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/app/version": (request) =>
        hasCookie(request) ? new Response("v5.0.1\n") : new Response("", { status: 403 }),
    });

    expect(await createQbittorrentAdapter(SETTINGS, fetch).version()).toBe("v5.0.1");
    expect(formOf(asked[0]).get("password")).toBe("secret");
    expect(asked[0]?.headers["referer"]).toBe("http://qbittorrent:8080/");
  });

  it("logs in to qBittorrent 5, which names its cookie after its port and says nothing", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": () =>
        new Response(null, {
          status: 204,
          headers: {
            "set-cookie": "QBT_SID_18080=4HeAsYe1BDH5+QF3L/9=; HttpOnly; SameSite=Lax; path=/",
          },
        }),
      "GET /api/v2/app/version": (request) =>
        request.headers["cookie"] === "QBT_SID_18080=4HeAsYe1BDH5+QF3L/9="
          ? new Response("v5.2.3")
          : new Response("", { status: 403 }),
    });

    expect(await createQbittorrentAdapter(SETTINGS, fetch).version()).toBe("v5.2.3");
  });

  it("says the password was wrong, as qBittorrent 5 says it", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": () => new Response("", { status: 401 }),
    });

    await expect(createQbittorrentAdapter(SETTINGS, fetch).version()).rejects.toThrow(
      "qBittorrent rejected the username or password",
    );
  });

  it("says the password was wrong", async () => {
    const { fetch } = aFakeClient({ "POST /api/v2/auth/login": () => new Response("Fails.") });

    await expect(createQbittorrentAdapter(SETTINGS, fetch).version()).rejects.toThrow(
      "qBittorrent rejected the username or password",
    );
    await expect(createQbittorrentAdapter(SETTINGS, fetch).version()).rejects.toMatchObject({
      problemCode: "DownloadClientLoginRefused",
    });
  });

  it("says when it has banned Valence for too many wrong passwords", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": () => new Response("", { status: 403 }),
    });

    await expect(createQbittorrentAdapter(SETTINGS, fetch).version()).rejects.toThrow(
      "blocked this address",
    );
  });

  it("logs in again when the cookie lapses", async () => {
    let logins = 0;
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": () => {
        logins += 1;

        return loggingIn(logins === 1 ? "SID=old" : "SID=abc")();
      },
      "GET /api/v2/app/version": (request) =>
        hasCookie(request) ? new Response("v4.6.2") : new Response("", { status: 403 }),
    });

    expect(await createQbittorrentAdapter(SETTINGS, fetch).version()).toBe("v4.6.2");
    expect(logins).toBe(2);
  });

  it("gives up when a fresh cookie is refused too", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/app/version": () => new Response("", { status: 403 }),
    });

    await expect(createQbittorrentAdapter(SETTINGS, fetch).version()).rejects.toThrow(
      "rejected the username or password",
    );
  });

  it("works without a login where qBittorrent lets this address straight in", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": () => new Response("Ok."),
      "GET /api/v2/app/version": () => new Response("v5.0.1"),
    });
    const adapter = createQbittorrentAdapter(SETTINGS, fetch);

    await adapter.version();
    await adapter.version();

    expect(asked.filter((request) => request.url.pathname.endsWith("/login"))).toHaveLength(1);
    expect(asked[1]?.headers["cookie"]).toBeUndefined();
  });

  it("adds a magnet link in its category, and names it by its hash", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/createCategory": () => new Response("", { status: 409 }),
      "POST /api/v2/torrents/add": () => new Response("Ok."),
    });

    expect(
      await createQbittorrentAdapter(SETTINGS, fetch).add(
        { kind: "magnet", url: MAGNET },
        "Dune",
        "valence",
      ),
    ).toBe(HASH);

    const added = asked.find((request) => request.url.pathname.endsWith("/add"));

    expect(added?.body).toBeInstanceOf(FormData);

    const form = added?.body instanceof FormData ? added.body : new FormData();

    expect(form.get("urls")).toBe(MAGNET);
    expect(form.get("category")).toBe("valence");
    expect(formOf(asked[1]).get("category")).toBe("valence");
  });

  it("adds a torrent file", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/createCategory": () => new Response(""),
      "POST /api/v2/torrents/add": () => new Response("Ok."),
    });
    const bytes = new TextEncoder().encode(
      "d4:infod6:lengthi5e4:name3:abc12:piece lengthi16384e6:pieces0:ee",
    );

    expect(
      await createQbittorrentAdapter(SETTINGS, fetch).add(
        { kind: "torrent", bytes },
        "Abc",
        "valence",
      ),
    ).toBe("f697e5114ed0e822312d869e459189a9cb0124a5");

    const added = asked.find((request) => request.url.pathname.endsWith("/add"));
    const form = added?.body instanceof FormData ? added.body : new FormData();

    expect(form.get("torrents")).toBeInstanceOf(Blob);
  });

  it("follows a torrent it already had, filing it under its category", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/createCategory": () => new Response("", { status: 409 }),
      "POST /api/v2/torrents/add": () => new Response("Conflict", { status: 409 }),
      "POST /api/v2/torrents/setCategory": () => new Response(""),
    });

    expect(
      await createQbittorrentAdapter(SETTINGS, fetch).add(
        { kind: "magnet", url: MAGNET },
        "Dune",
        "valence",
      ),
    ).toBe(HASH);
    expect(formOf(asked.at(-1))).toEqual(
      new URLSearchParams({ hashes: HASH, category: "valence" }),
    );
  });

  it("fetches one file of a torrent, waiting for qBittorrent to know it, and leaves the rest out", async () => {
    let filesAsked = 0;
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/createCategory": () => new Response(""),
      "POST /api/v2/torrents/add": () => new Response("Ok."),
      "GET /api/v2/torrents/files": () => {
        filesAsked += 1;

        return filesAsked === 1
          ? new Response("Not Found", { status: 404 })
          : Response.json([
              { index: 0, name: "381000/a.epub", priority: 1 },
              { index: 1, name: "381000/b.epub", priority: 1 },
              { index: 2, name: "381000/c.epub", priority: 1 },
            ]);
      },
      "POST /api/v2/torrents/filePrio": () => new Response(""),
      "POST /api/v2/torrents/renameFile": () => new Response(""),
      "POST /api/v2/torrents/start": () => new Response(""),
    });
    const bytes = new TextEncoder().encode(
      "d4:infod6:lengthi5e4:name3:abc12:piece lengthi16384e6:pieces0:ee",
    );

    await createQbittorrentAdapter(SETTINGS, fetch).add(
      { kind: "torrent", bytes, onlyFile: { path: "381000/b.epub", name: "Dune.epub" } },
      "Dune",
      "valence",
    );

    const said = (ending: string) =>
      asked.filter((request) => request.url.pathname.endsWith(ending)).map(formOf);

    expect(filesAsked).toBe(2);
    expect(said("/filePrio").map((form) => [form.get("id"), form.get("priority")])).toEqual([
      ["0|2", "0"],
      ["1", "1"],
    ]);
    expect(said("/renameFile")[0]?.get("newPath")).toBe("381000/Dune.epub");
    expect(said("/start")).toHaveLength(1);
  });

  it("leaves out the rest of a torrent it already had whose files were never narrowed, and only lets this one in where they were", async () => {
    const asking = (priorities: number[]) =>
      aFakeClient({
        "POST /api/v2/auth/login": loggingIn(),
        "POST /api/v2/torrents/createCategory": () => new Response("", { status: 409 }),
        "POST /api/v2/torrents/add": () => new Response("Conflict", { status: 409 }),
        "POST /api/v2/torrents/setCategory": () => new Response(""),
        "GET /api/v2/torrents/files": () =>
          Response.json(
            priorities.map((priority, index) => ({
              index,
              name: `f/${index.toString()}`,
              priority,
            })),
          ),
        "POST /api/v2/torrents/filePrio": () => new Response(""),
        "POST /api/v2/torrents/start": () => new Response(""),
      });
    const priorities = async (given: number[]) => {
      const { fetch, asked } = asking(given);

      await createQbittorrentAdapter(SETTINGS, fetch).add(
        {
          kind: "torrent",
          bytes: new TextEncoder().encode(
            "d4:infod6:lengthi5e4:name3:abc12:piece lengthi16384e6:pieces0:ee",
          ),
          onlyFile: { path: "f/1", name: "1" },
        },
        "Dune",
        "valence",
      );

      return asked
        .filter((request) => request.url.pathname.endsWith("/filePrio"))
        .map((request) => [formOf(request).get("id"), formOf(request).get("priority")]);
    };

    expect(await priorities([1, 1, 1])).toEqual([
      ["0|2", "0"],
      ["1", "1"],
    ]);
    expect(await priorities([1, 0, 0])).toEqual([["1", "1"]]);
  });

  it("refuses an NZB, and a torrent it cannot read", async () => {
    const adapter = createQbittorrentAdapter(SETTINGS, aFakeClient({}).fetch);

    await expect(
      adapter.add({ kind: "nzb", bytes: new Uint8Array() }, "Dune", "valence"),
    ).rejects.toThrow("accepts torrents, not NZBs");
    await expect(
      adapter.add(
        { kind: "torrent", bytes: new TextEncoder().encode("<html>") },
        "Dune",
        "valence",
      ),
    ).rejects.toThrow("isn’t a torrent Valence can read");
  });

  it("refuses a release found on Soulseek, which it cannot fetch", async () => {
    await expect(
      createQbittorrentAdapter(SETTINGS, aFakeClient({}).fetch).add(
        { kind: "found", ref: "user/Homogenic" },
        "Homogenic",
        "valence",
      ),
    ).rejects.toThrow("can’t take Soulseek releases");
  });

  it("says so when the category cannot be made, or the torrent is refused", async () => {
    const refusingCategory = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/createCategory": () => new Response("", { status: 400 }),
    });

    await expect(
      createQbittorrentAdapter(SETTINGS, refusingCategory.fetch).add(
        { kind: "magnet", url: MAGNET },
        "Dune",
        "valence",
      ),
    ).rejects.toThrow("couldn’t create the category valence");

    const refusingTorrent = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/createCategory": () => new Response(""),
      "POST /api/v2/torrents/add": () => new Response("Fails."),
    });

    await expect(
      createQbittorrentAdapter(SETTINGS, refusingTorrent.fetch).add(
        { kind: "magnet", url: MAGNET },
        "Dune",
        "valence",
      ),
    ).rejects.toThrow("rejected the torrent");
  });

  it("lists only its own category, reading each torrent’s state", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/torrents/info": () =>
        Response.json([
          {
            hash: HASH.toUpperCase(),
            name: "Dune",
            state: "downloading",
            progress: 0.25,
            size: 4000,
            completed: 1000,
            dlspeed: 500,
            upspeed: 20,
            eta: 6,
            num_seeds: 12,
            num_leechs: 3,
            content_path: "/downloads/valence/Dune",
          },
          {
            hash: "b",
            name: "Arrival",
            state: "stalledDL",
            progress: 0.5,
            total_size: 10,
            eta: 8_640_000,
          },
          { hash: "c", name: "Heat", state: "missingFiles", progress: 0.1 },
          { hash: "d", name: "Alien", state: "somethingNew", progress: 2 },
        ]),
    });

    const [dune, arrival, heat, alien] = await createQbittorrentAdapter(SETTINGS, fetch).list();

    expect(asked.at(-1)?.url.searchParams.get("category")).toBe("valence");
    expect(dune).toEqual({
      remoteId: HASH,
      title: "Dune",
      state: "downloading",
      problem: null,
      progress: 0.25,
      sizeBytes: 4000,
      doneBytes: 1000,
      downloadBytesPerSecond: 500,
      uploadBytesPerSecond: 20,
      secondsLeft: 6,
      seeds: 12,
      peers: 3,
      uploadedBytes: null,
      seedingSeconds: null,
      path: "/downloads/valence/Dune",
    });
    expect(arrival?.path).toBeNull();
    expect(arrival?.state).toBe("stalled");
    expect(arrival?.doneBytes).toEqual(5);
    expect(arrival?.secondsLeft).toBeNull();
    expect(heat?.state).toEqual("failed");
    expect(heat?.problem).toEqual("qBittorrent can’t find its files");
    expect(heat?.sizeBytes).toBeNull();
    expect(heat?.doneBytes).toBeNull();
    expect(alien?.state).toBe("queued");
    expect(alien?.progress).toBe(1);
  });

  it("counts a torrent as done only once it has every piece, and not while it is checked", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/torrents/info": () =>
        Response.json([
          { hash: "a", name: "Whole", state: "stalledUP", progress: 1, amount_left: 0 },
          { hash: "b", name: "Checking", state: "checkingUP", progress: 0.4, amount_left: 0 },
          { hash: "c", name: "Short", state: "stalledUP", progress: 1, amount_left: 16_777_216 },
          { hash: "d", name: "Older", state: "uploading", progress: 0.99 },
          { hash: "e", name: "Older whole", state: "pausedUP", progress: 1 },
        ]),
    });

    const listed = await createQbittorrentAdapter(SETTINGS, fetch).list();

    expect(listed.map((torrent) => torrent.state)).toEqual([
      "done",
      "processing",
      "processing",
      "processing",
      "done",
    ]);
  });

  it("lays a torrent out by its pieces, each file where it starts and whether it is fetched", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/torrents/properties": () => Response.json({ piece_size: 2_097_152 }),
      "GET /api/v2/torrents/files": () =>
        Response.json([
          { index: 0, name: "Pack/Episode 1.mkv", size: 1000, priority: 1 },
          { index: 1, name: "Pack/Episode 2.mkv", size: 3000, priority: 0 },
          { index: 2, name: "Pack/notes.txt", size: 20 },
        ]),
    });

    expect(await createQbittorrentAdapter(SETTINGS, fetch).layout?.(HASH)).toEqual({
      pieceBytes: 2_097_152,
      files: [
        { name: "Pack/Episode 1.mkv", offsetBytes: 0, sizeBytes: 1000, isWanted: true },
        { name: "Pack/Episode 2.mkv", offsetBytes: 1000, sizeBytes: 3000, isWanted: false },
        { name: "Pack/notes.txt", offsetBytes: 4000, sizeBytes: 20, isWanted: true },
      ],
    });
  });

  it("cannot lay a torrent out where it does not say how big a file is", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/torrents/properties": () => Response.json({ piece_size: 2_097_152 }),
      "GET /api/v2/torrents/files": () => Response.json([{ index: 0, name: "Episode.mkv" }]),
    });

    expect(await createQbittorrentAdapter(SETTINGS, fetch).layout?.(HASH)).toBeNull();
  });

  it("asks qBittorrent to check a torrent again", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/recheck": () => new Response(""),
    });

    await createQbittorrentAdapter(SETTINGS, fetch).recheck?.(HASH);

    expect(asked.at(-1)?.url.pathname).toBe("/api/v2/torrents/recheck");
    expect(formOf(asked.at(-1)).get("hashes")).toBe(HASH);
  });

  it("reads a magnet still fetching its metadata as that, with no size yet", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/torrents/info": () =>
        Response.json([
          { hash: "a", name: "Dune", state: "metaDL", progress: 0, size: 0, num_seeds: 0 },
          { hash: "b", name: "Heat", state: "forcedMetaDL", progress: 0, size: 0 },
        ]),
    });

    const [dune, heat] = await createQbittorrentAdapter(SETTINGS, fetch).list();

    expect(dune?.state).toBe("metadata");
    expect(dune?.sizeBytes).toBeNull();
    expect(dune?.seeds).toBe(0);
    expect(heat?.state).toBe("metadata");
  });

  it("lists every one of its categories", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/torrents/info": (request) =>
        Response.json([
          {
            hash: request.url.searchParams.get("category") ?? "",
            name: "x",
            state: "uploading",
            progress: 1,
          },
        ]),
    });

    const listed = await createQbittorrentAdapter(
      { ...SETTINGS, categories: ["valence-films", "valence-series"] },
      fetch,
    ).list();

    expect(listed.map((item) => item.remoteId)).toEqual(["valence-films", "valence-series"]);
    expect(asked.filter((request) => request.url.pathname.endsWith("/info"))).toHaveLength(2);
  });

  it("reads how fast it is going altogether", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/transfer/info": () => Response.json({ dl_info_speed: 900, up_info_speed: 40 }),
    });

    expect(await createQbittorrentAdapter(SETTINGS, fetch).speeds()).toEqual({
      downloadBytesPerSecond: 900,
      uploadBytesPerSecond: 40,
    });
  });

  it("says what it answered where it did not answer well", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/transfer/info": () => new Response("", { status: 500 }),
    });

    await expect(createQbittorrentAdapter(SETTINGS, fetch).speeds()).rejects.toThrow(
      "qBittorrent returned 500",
    );
  });

  it("stops and starts a torrent in qBittorrent 5", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/stop": () => new Response(""),
      "POST /api/v2/torrents/start": () => new Response(""),
    });
    const adapter = createQbittorrentAdapter(SETTINGS, fetch);

    await adapter.pause(HASH);
    await adapter.resume(HASH);

    expect(asked.map((request) => request.url.pathname)).toEqual([
      "/api/v2/auth/login",
      "/api/v2/torrents/stop",
      "/api/v2/torrents/start",
    ]);
    expect(formOf(asked[1]).get("hashes")).toBe(HASH);
  });

  it("pauses and resumes a torrent in qBittorrent 4", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/pause": () => new Response(""),
      "POST /api/v2/torrents/resume": () => new Response(""),
    });
    const adapter = createQbittorrentAdapter(SETTINGS, fetch);

    await adapter.pause(HASH);
    await adapter.resume(HASH);

    expect(asked.map((request) => request.url.pathname)).toContain("/api/v2/torrents/resume");
  });

  it("says so where stopping is refused outright", async () => {
    const { fetch } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/stop": () => new Response("", { status: 409 }),
    });

    await expect(createQbittorrentAdapter(SETTINGS, fetch).pause(HASH)).rejects.toThrow(
      "returned 409",
    );
  });

  it("removes a torrent, deleting its files only where asked", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/delete": () => new Response(""),
    });
    const adapter = createQbittorrentAdapter(SETTINGS, fetch);

    await adapter.remove(HASH, true);
    await adapter.remove(HASH, false);

    expect(formOf(asked[1]).get("deleteFiles")).toBe("true");
    expect(formOf(asked[2]).get("deleteFiles")).toBe("false");
  });

  it("lists a torrent’s files once it knows them, and leaves out the ones asked", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "GET /api/v2/torrents/files": (request) =>
        Response.json(
          request.url.searchParams.get("hash") === HASH
            ? [
                { index: 0, name: "Dune/Dune.mkv" },
                { index: 1, name: "Dune/QUOKKA.txt" },
              ]
            : [],
        ),
      "POST /api/v2/torrents/filePrio": () => new Response(""),
    });
    const adapter = createQbittorrentAdapter(SETTINGS, fetch);

    expect(await adapter.files?.(HASH)).toEqual([
      { index: 0, name: "Dune/Dune.mkv" },
      { index: 1, name: "Dune/QUOKKA.txt" },
    ]);
    expect(await adapter.files?.("not-yet")).toBeNull();

    await adapter.skip?.(HASH, [1, 3]);
    await adapter.skip?.(HASH, []);

    expect(formOf(asked.at(-1))).toEqual(
      new URLSearchParams({ hash: HASH, id: "1|3", priority: "0" }),
    );
    expect(asked.filter((request) => request.url.pathname.endsWith("/filePrio"))).toHaveLength(1);

    await adapter.want?.(HASH, [3]);
    await adapter.want?.(HASH, []);

    expect(formOf(asked.at(-1))).toEqual(
      new URLSearchParams({ hash: HASH, id: "3", priority: "1" }),
    );
    expect(asked.filter((request) => request.url.pathname.endsWith("/filePrio"))).toHaveLength(2);
  });

  it("refuses a magnet link that carries a second address", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /api/v2/auth/login": loggingIn(),
      "POST /api/v2/torrents/createCategory": () => new Response("", { status: 409 }),
      "POST /api/v2/torrents/add": () => new Response("Ok."),
    });

    await expect(
      createQbittorrentAdapter(SETTINGS, fetch).add(
        { kind: "magnet", url: `${MAGNET}\nhttp://10.0.0.5/x` },
        "Dune",
        "valence",
      ),
    ).rejects.toThrow();
    expect(asked.some((request) => request.url.pathname.endsWith("/add"))).toBe(false);
  });
});
