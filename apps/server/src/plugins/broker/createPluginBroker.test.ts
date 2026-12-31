import { generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type { PluginFetchInit } from "@ValenceServer/plugins/network/createPluginFetch";
import { PluginManifestSchema } from "@ValenceSDK/manifest/PluginManifestSchema";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { createMemoryPluginStore } from "@ValenceServer/plugins/store/createMemoryPluginStore";
import { createPluginBroker } from "@ValenceServer/plugins/broker/createPluginBroker";
import type { Permission } from "@ValenceSDK/manifest/PermissionSchema";
import { A_PLUGIN_MEDIA_FOR_TEST } from "@ValenceServer/plugins/broker/A_PLUGIN_MEDIA_FOR_TEST";
import { aPluginHostForTest } from "@ValenceServer/plugins/broker/aPluginHostForTest";
import type { BrokerScope } from "@ValenceServer/plugins/broker/BrokerScope";

const AS_P1 = {
  kind: "account",
  accountId: "a1",
  profileId: "p1",
  isAdministrator: false,
} as const;

const VIEWER: BrokerScope = {
  kind: "viewer",
  profileId: "p1",
  accountId: "a1",
  isAdmin: false,
  isChild: false,
  reads: AS_P1,
};

const BACKGROUND: BrokerScope = { kind: "background", profileId: null };

const ABOUT_P2: BrokerScope = { kind: "background", profileId: "p2" };

const AS_P2_IN_THE_BACKGROUND = {
  kind: "account",
  accountId: "a1",
  profileId: "p2",
  isAdministrator: false,
  lockedLibraries: ["locked"],
} as const;

const manifestWith = (
  permissions: Permission[],
  contributes: object = {},
  suitableForChildren = false,
) =>
  PluginManifestSchema.parse({
    manifestVersion: 2,
    id: "broker-test",
    name: "Broker Test",
    version: "1.0.0",
    apiVersion: "^1.7",
    suitableForChildren,
    author: { name: "Tester" },
    description: "Tests the broker.",
    permissions,
    contributes,
    entry: "dist/plugin.js",
    settings: [
      { id: "clientId", label: "Client id", kind: "text" },
      { id: "server", label: "Server", kind: "address" },
    ],
  });

const build = (
  permissions: Permission[],
  contributes: object = {},
  emitted: number[] = [],
  lookedUp = new Map<string, number[]>(),
  suitableForChildren = false,
) => {
  const store = createMemoryPluginStore();
  const host = aPluginHostForTest();
  const fetch = vi.fn((_url: string, _init?: PluginFetchInit) =>
    Promise.resolve({ status: 200, headers: {}, text: "ok" }),
  );
  const tokensFor = vi.fn(() =>
    Promise.resolve({ accessToken: "token", expiresAt: null, account: "me" }),
  );
  const log = vi.fn();
  const broker = createPluginBroker({
    installation: {
      id: "broker-test",
      manifest: manifestWith(permissions, contributes, suitableForChildren),
      settings: { clientId: "abc" },
    },
    store,
    host,
    fetch,
    tokensFor,
    seal: (secret: string) => `sealed:${secret}`,
    open: (sealed: string) => (sealed.startsWith("sealed:") ? sealed.slice(7) : null),
    log,
    emitted,
    lookedUp,
  });
  const ask = async (method: string, args: JsonValue[], scope: BrokerScope | null = VIEWER) =>
    JsonValueSchema.parse(JSON.parse(await broker(method, JSON.stringify(args), scope)));

  return { store, host, fetch, tokensFor, log, broker, ask };
};

describe("the plugin broker", () => {
  it("refuses a method it does not know and arguments it cannot read", async () => {
    const { broker, ask } = build([]);

    await expect(ask("files.read", [])).rejects.toThrow("Valence has no files.read");
    await expect(broker("settings.read", "not json", VIEWER)).rejects.toThrow("could not read");
    await expect(ask("log.info", [42])).rejects.toThrow("could not read");
  });

  it("reads settings and writes logs without any permission, with what each log is about", async () => {
    const { ask, log } = build([]);

    expect(await ask("settings.read", [])).toEqual({ clientId: "abc" });
    expect(await ask("log.warn", ["careful", { count: 1 }])).toBeNull();
    expect(log).toHaveBeenCalledWith("warn", "careful (count=1)");
    await ask("log.info", ["hello"]);
    await ask("log.error", ["oops"]);
    expect(log).toHaveBeenCalledWith("info", "hello");
    expect(log).toHaveBeenCalledWith("error", "oops");
  });

  it("keeps nothing for a plugin without storage", async () => {
    const { ask } = build([]);

    await expect(ask("storage.set", ["k", 1])).rejects.toThrow("not given the storage permission");
    await expect(ask("storage.get", ["k"])).rejects.toThrow("not given the storage permission");
    await expect(ask("storage.delete", ["k"])).rejects.toThrow("not given the storage permission");
    await expect(ask("storage.keys", [])).rejects.toThrow("not given the storage permission");
  });

  it("keeps, reads, lists and forgets values within the quota", async () => {
    const { ask } = build([{ kind: "storage", quotaBytes: 100 }]);

    await ask("storage.set", ["sync:a", { done: true }]);
    await ask("storage.set", ["sync:b", [1, 2]]);
    await ask("storage.set", ["other", "x"]);

    expect(await ask("storage.get", ["sync:a"])).toEqual({ done: true });
    expect(await ask("storage.keys", ["sync:"])).toEqual(["sync:a", "sync:b"]);
    expect(await ask("storage.keys", [])).toEqual(["other", "sync:a", "sync:b"]);

    await ask("storage.delete", ["sync:a"]);

    expect(await ask("storage.get", ["sync:a"])).toBeNull();
  });

  it("refuses a value that would pass the quota, counting a replaced key once", async () => {
    const { ask } = build([{ kind: "storage", quotaBytes: 40 }]);

    await ask("storage.set", ["k", "x".repeat(20)]);
    await ask("storage.set", ["k", "y".repeat(30)]);
    await expect(ask("storage.set", ["k2", "z".repeat(20)])).rejects.toThrow(
      "used all of the 40 bytes",
    );
  });

  it("keeps within the quota when many values are set at once", async () => {
    const { ask } = build([{ kind: "storage", quotaBytes: 60 }]);
    const keys = ["k1", "k2", "k3", "k4", "k5"];

    const settled = await Promise.allSettled(
      keys.map((key) => ask("storage.set", [key, "x".repeat(20)])),
    );

    expect(settled.filter((one) => one.status === "fulfilled")).toHaveLength(2);

    expect(await ask("storage.keys", [])).toHaveLength(2);
  });

  it("fetches only with the network permission", async () => {
    const without = build([]);

    await expect(without.ask("http.fetch", ["https://api.example.com/"])).rejects.toThrow(
      "network",
    );

    const withNetwork = build([{ kind: "network", hosts: ["api.example.com"] }]);

    expect(
      await withNetwork.ask("http.fetch", ["https://api.example.com/", { method: "GET" }]),
    ).toEqual({
      status: 200,
      headers: {},
      text: "ok",
    });
    expect(withNetwork.fetch).toHaveBeenCalledWith("https://api.example.com/", {
      method: "GET",
      as: "text",
    });
  });

  it("fetches with a local service alone, the fetch itself keeping it to that service", async () => {
    const withLocal = build([{ kind: "local", setting: "server" }]);

    expect(
      await withLocal.ask("http.fetch", ["http://192.168.1.20:5030/api", { method: "GET" }]),
    ).toEqual({ status: 200, headers: {}, text: "ok" });
  });

  it("fetches bytes as base64, with the same permission", async () => {
    const without = build([]);

    await expect(without.ask("http.fetchBytes", ["https://api.example.com/"])).rejects.toThrow(
      "network",
    );

    const { ask, fetch } = build([{ kind: "network", hosts: ["api.example.com"] }]);

    fetch.mockResolvedValueOnce({ status: 200, headers: {}, text: "iVBORw0K" });

    expect(await ask("http.fetchBytes", ["https://api.example.com/cover.png"])).toEqual({
      status: 200,
      headers: {},
      base64: "iVBORw0K",
    });
    expect(fetch).toHaveBeenLastCalledWith("https://api.example.com/cover.png", { as: "base64" });
  });

  it("hashes, makes random bytes and checks signatures without any permission", async () => {
    const { ask } = build([]);
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const pem = publicKey.export({ format: "pem", type: "spki" }).toString();

    expect(await ask("crypto.digest", ["md5", "hello"])).toBe("5d41402abc4b2a76b9719d911017c592");
    expect(await ask("crypto.digest", ["sha256", "aGVsbG8=", "base64", "base64"])).toBe(
      "LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=",
    );

    const random = await ask("crypto.random", [16]);

    expect(random).toMatch(/^[0-9a-f]{32}$/u);
    expect(await ask("crypto.random", [16])).not.toBe(random);
    await expect(ask("crypto.random", [4096])).rejects.toThrow();

    const signature = sign(null, Buffer.from("signed"), privateKey).toString("hex");

    expect(await ask("crypto.verify", ["ed25519", pem, "signed", signature])).toBe(true);
    expect(await ask("crypto.verify", ["ed25519", pem, "changed", signature])).toBe(false);
  });

  it("waits as long as a plugin asks, up to five seconds", async () => {
    const { ask } = build([]);
    const started = Date.now();

    expect(await ask("time.wait", [20])).toBeNull();
    expect(Date.now() - started).toBeGreaterThanOrEqual(15);
    await expect(ask("time.wait", [5001])).rejects.toThrow();
    await expect(ask("time.wait", [-1])).rejects.toThrow();
  });

  it("sends a form as multipart, and refuses a body and a form together", async () => {
    const { ask, fetch } = build([{ kind: "network", hosts: ["api.example.com"] }]);

    await ask("http.fetch", [
      "https://api.example.com/upload",
      { method: "POST", headers: { "Content-Type": "text/plain" }, form: { seed: "1" } },
    ]);

    const [, sent] = fetch.mock.lastCall ?? [];

    expect(sent?.headers?.["content-type"]).toMatch(/^multipart\/form-data; boundary=valence-/);
    expect(Buffer.isBuffer(sent?.body) ? sent.body.toString() : "").toContain('name="seed"');
    await expect(
      ask("http.fetch", [
        "https://api.example.com/",
        { method: "POST", body: "x", form: { a: "b" } },
      ]),
    ).rejects.toThrow();
  });

  it("reads the library only with the library permission", async () => {
    const without = build([]);

    await expect(without.ask("library.search", ["x"])).rejects.toThrow("library");
    await expect(without.ask("library.get", ["m1"])).rejects.toThrow("library");
    await expect(without.ask("music.findTrack", [{ title: "t", artist: "a" }])).rejects.toThrow(
      "library",
    );

    const { ask, host } = build([{ kind: "library", access: "read" }]);

    expect(await ask("library.get", ["m1"])).toEqual(A_PLUGIN_MEDIA_FOR_TEST);
    expect(host.library.get).toHaveBeenCalledWith("m1", AS_P1);
    expect(await ask("library.search", ["Series", ["series"]])).toEqual([A_PLUGIN_MEDIA_FOR_TEST]);
    expect(host.library.search).toHaveBeenCalledWith("Series", ["series"], AS_P1);
    expect(await ask("library.search", ["Series"])).toEqual([A_PLUGIN_MEDIA_FOR_TEST]);
    expect(await ask("library.findByExternalId", ["anilist", "154587"])).toEqual([
      A_PLUGIN_MEDIA_FOR_TEST,
    ]);
    expect(await ask("library.episodes", ["s1"])).toEqual([A_PLUGIN_MEDIA_FOR_TEST]);
    expect(
      await ask("music.findTrack", [{ title: "Song", artist: "Band", isrc: "GB1" }]),
    ).toBeNull();
    expect(host.music.findTrack).toHaveBeenCalledWith(
      { title: "Song", artist: "Band", album: null, isrc: "GB1" },
      AS_P1,
    );
  });

  it("reads the library from a page as the person looking, and for nobody else", async () => {
    const { ask, host } = build([{ kind: "library", access: "read" }]);

    expect(await ask("library.get", ["m1", { profileId: "p1" }])).toEqual(A_PLUGIN_MEDIA_FOR_TEST);
    expect(host.library.get).toHaveBeenLastCalledWith("m1", AS_P1);
    await expect(ask("library.get", ["m1", { profileId: "p2" }])).rejects.toThrow(
      "only act for the person using it",
    );
  });

  it("reads the library in the background only as a person who used the plugin", async () => {
    const { ask, host, store } = build([{ kind: "library", access: "read" }]);

    await expect(ask("library.get", ["m1"], BACKGROUND)).rejects.toThrow(
      "must say which person it is reading the library for",
    );
    await expect(ask("library.get", ["m1", { profileId: "p2" }], BACKGROUND)).rejects.toThrow(
      "people who have used it",
    );
    await expect(ask("library.get", ["m1"], ABOUT_P2)).rejects.toThrow("people who have used it");
    expect(host.library.get).not.toHaveBeenCalled();

    await store.rememberProfile("broker-test", "p2");

    expect(await ask("library.get", ["m1"], ABOUT_P2)).toEqual(A_PLUGIN_MEDIA_FOR_TEST);
    expect(host.viewerOf).toHaveBeenLastCalledWith("p2");
    expect(host.library.get).toHaveBeenLastCalledWith("m1", AS_P2_IN_THE_BACKGROUND);

    await ask("library.search", ["Series", null, { profileId: "p2" }], BACKGROUND);
    expect(host.library.search).toHaveBeenLastCalledWith("Series", [], AS_P2_IN_THE_BACKGROUND);
    await ask("library.findByExternalId", ["tmdb", "1", { profileId: "p2" }], BACKGROUND);
    expect(host.library.findByExternalId).toHaveBeenLastCalledWith(
      "tmdb",
      "1",
      AS_P2_IN_THE_BACKGROUND,
    );
    await ask("library.episodes", ["s1", { profileId: "p2" }], BACKGROUND);
    expect(host.library.episodes).toHaveBeenLastCalledWith("s1", AS_P2_IN_THE_BACKGROUND);
    await ask(
      "music.findTrack",
      [{ title: "Song", artist: "Band" }, { profileId: "p2" }],
      BACKGROUND,
    );
    expect(host.music.findTrack).toHaveBeenLastCalledWith(
      { title: "Song", artist: "Band", album: null, isrc: null },
      AS_P2_IN_THE_BACKGROUND,
    );
  });

  it("reads the whole library in the background only with the everything permission", async () => {
    const { ask, host } = build([{ kind: "library", access: "everything" }]);

    expect(await ask("library.get", ["m1"], BACKGROUND)).toEqual(A_PLUGIN_MEDIA_FOR_TEST);
    expect(host.library.get).toHaveBeenLastCalledWith("m1", { kind: "server" });
    expect(await ask("library.get", ["m1"], VIEWER)).toEqual(A_PLUGIN_MEDIA_FOR_TEST);
    expect(host.library.get).toHaveBeenLastCalledWith("m1", AS_P1);
    await expect(ask("library.get", ["m1"], null)).rejects.toThrow("after the work it belonged to");
  });

  it("reads nothing of the library or the people for a request nobody signed in to", async () => {
    const nobody: BrokerScope = { kind: "nobody" };
    const { ask } = build([
      { kind: "library", access: "everything" },
      { kind: "requests", access: "create" },
    ]);

    await expect(ask("library.get", ["m1"], nobody)).rejects.toThrow("nobody signed in to");
    await expect(ask("library.get", ["m1", { profileId: "p1" }], nobody)).rejects.toThrow(
      "nobody signed in to",
    );
    await expect(ask("profiles.list", [], nobody)).rejects.toThrow("nobody signed in to");
    await expect(ask("requests.searchCatalogue", ["x", "film"], nobody)).rejects.toThrow(
      "nobody signed in to",
    );
  });

  it("refuses a reading it cannot make sense of", async () => {
    const { ask } = build([{ kind: "library", access: "read" }]);

    await expect(ask("library.get", ["m1", { profileId: "p1", as: "server" }])).rejects.toThrow(
      "could not read",
    );
  });

  it("lists, browses and details the library as the person, within their limits", async () => {
    const without = build([]);

    await expect(without.ask("library.list", [{ kind: "film" }])).rejects.toThrow("library");

    const { ask, host, store } = build([{ kind: "library", access: "read" }]);

    expect(await ask("library.list", [{ kind: "album", after: "mark", limit: 50 }])).toEqual({
      items: [A_PLUGIN_MEDIA_FOR_TEST],
      next: null,
    });
    expect(host.library.list).toHaveBeenLastCalledWith(
      { kind: "album", after: "mark", limit: 50 },
      AS_P1,
    );
    await ask("library.list", [{ kind: "artist" }]);
    expect(host.library.list).toHaveBeenLastCalledWith(
      { kind: "artist", after: null, limit: 200 },
      AS_P1,
    );
    await ask("library.children", ["album-1"]);
    expect(host.library.children).toHaveBeenLastCalledWith("album-1", AS_P1);
    await ask("library.details", [["m1", "m2"]]);
    expect(host.library.details).toHaveBeenLastCalledWith(["m1", "m2"], AS_P1);

    await expect(ask("library.list", [{ kind: "film" }], BACKGROUND)).rejects.toThrow(
      "which person",
    );
    await store.rememberProfile("broker-test", "p2");
    await ask("library.children", ["album-1", { profileId: "p2" }], BACKGROUND);
    expect(host.library.children).toHaveBeenLastCalledWith("album-1", AS_P2_IN_THE_BACKGROUND);
  });

  it("refuses a page or a batch too big, and a list of something it does not know", async () => {
    const { ask } = build([{ kind: "library", access: "read" }]);

    await expect(ask("library.list", [{ kind: "film", limit: 201 }])).rejects.toThrow(
      "could not read",
    );
    await expect(ask("library.list", [{ kind: "playlist" }])).rejects.toThrow("could not read");
    await expect(
      ask("library.details", [Array.from({ length: 201 }, (_, at) => `m${at.toString()}`)]),
    ).rejects.toThrow("could not read");
    await expect(
      build([{ kind: "viewing", access: "read" }]).ask("viewing.state", [
        "p1",
        Array.from({ length: 201 }, (_, at) => `m${at.toString()}`),
      ]),
    ).rejects.toThrow("could not read");
    await expect(build([]).ask("library.children", ["album-1"])).rejects.toThrow("library");
    await expect(build([]).ask("library.details", [["m1"]])).rejects.toThrow("library");
  });

  it("reads where a person stands with things only with viewing, and only for them", async () => {
    await expect(build([]).ask("viewing.state", ["p1", ["m1"]])).rejects.toThrow("viewing");

    const { ask, host } = build([{ kind: "viewing", access: "read" }]);

    expect(await ask("viewing.state", ["p1", ["m1"]])).toEqual([]);
    expect(host.viewing.state).toHaveBeenLastCalledWith("p1", ["m1"]);
    await expect(ask("viewing.state", ["p2", ["m1"]])).rejects.toThrow("person using it");
  });

  it("reads viewing with read, and changes it only with write", async () => {
    const reader = build([{ kind: "viewing", access: "read" }]);

    expect(await reader.ask("viewing.progress", ["p1"])).toEqual([]);
    await expect(reader.ask("viewing.markWatched", ["p1", "m1"])).rejects.toThrow("not write");

    const writer = build([{ kind: "viewing", access: "write" }]);

    expect(await writer.ask("viewing.progress", ["p1", "2026-01-01T00:00:00Z"])).toEqual([]);
    await writer.ask("viewing.markWatched", ["p1", "m1", "2026-01-02T00:00:00Z"]);
    await writer.ask("viewing.markUnwatched", ["p1", "m1"]);
    expect(writer.host.viewing.markWatched).toHaveBeenCalledWith(
      "p1",
      "m1",
      "2026-01-02T00:00:00Z",
    );
    expect(writer.host.viewing.markUnwatched).toHaveBeenCalledWith("p1", "m1");
  });

  it("acts only for the viewer using a page", async () => {
    const { ask } = build([{ kind: "viewing", access: "write" }]);

    await expect(ask("viewing.markWatched", ["someone-else", "m1"])).rejects.toThrow(
      "only act for the person using it",
    );
  });

  it("acts in the background only for people who used or connected the plugin", async () => {
    const { ask, store } = build([{ kind: "viewing", access: "write" }]);

    await expect(ask("viewing.markWatched", ["p2", "m1"], BACKGROUND)).rejects.toThrow(
      "people who have used it",
    );

    await store.rememberProfile("broker-test", "p2");

    expect(await ask("viewing.markWatched", ["p2", "m1"], BACKGROUND)).toBeNull();
  });

  it("acts for the person a household event is about only in their viewing, and while they are here", async () => {
    const { ask, host } = build([
      { kind: "viewing", access: "write", household: true },
      { kind: "notifications" },
    ]);
    const HEARD_P2: BrokerScope = { kind: "background", profileId: "p2", isHousehold: true };

    expect(await ask("viewing.markWatched", ["p2", "m1"], HEARD_P2)).toBeNull();
    await expect(ask("viewing.markWatched", ["p2", "m1"], ABOUT_P2)).rejects.toThrow(
      "people who have used it",
    );
    await expect(ask("viewing.markWatched", ["p3", "m1"], HEARD_P2)).rejects.toThrow(
      "people who have used it",
    );
    await expect(
      ask("notifications.send", ["p2", { title: "Hi", body: "There" }], HEARD_P2),
    ).rejects.toThrow("people who have used it");

    vi.mocked(host.profiles.read).mockResolvedValueOnce(null);

    await expect(ask("viewing.markWatched", ["p2", "m1"], HEARD_P2)).rejects.toThrow(
      "no longer here",
    );

    const narrowed = build([{ kind: "viewing", access: "write" }]);

    await expect(narrowed.ask("viewing.markWatched", ["p2", "m1"], HEARD_P2)).rejects.toThrow(
      "people who have used it",
    );
  });

  it("reads the library for a home row as its person, and does nothing else for them", async () => {
    const { ask, host } = build([
      { kind: "library", access: "read" },
      { kind: "viewing", access: "write" },
    ]);
    const ROW_FOR_P2: BrokerScope = { kind: "background", profileId: "p2", isHomeRow: true };

    expect(await ask("library.get", ["m1"], ROW_FOR_P2)).toEqual(A_PLUGIN_MEDIA_FOR_TEST);
    expect(host.library.get).toHaveBeenLastCalledWith("m1", AS_P2_IN_THE_BACKGROUND);
    await expect(ask("library.get", ["m1", { profileId: "p3" }], ROW_FOR_P2)).rejects.toThrow(
      "people who have used it",
    );
    await expect(ask("viewing.markWatched", ["p2", "m1"], ROW_FOR_P2)).rejects.toThrow(
      "people who have used it",
    );
  });

  it("queues only declared jobs, for the person it runs for, within the limits", async () => {
    const { ask, host, store } = build([], { jobs: [{ id: "import", title: "Import" }] });

    await expect(ask("jobs.enqueue", ["import", { page: 1 }])).rejects.toThrow(
      "only queue work for people who have used it",
    );
    await store.rememberProfile("broker-test", "p1");

    expect(await ask("jobs.enqueue", ["import", { page: 1 }])).toEqual({ id: "job-1" });
    expect(host.jobs.enqueue).toHaveBeenLastCalledWith(
      { pluginId: "broker-test", kind: "import", payload: { page: 1 }, profileId: "p1" },
      0,
      null,
    );

    await ask("jobs.enqueue", ["import", null, { afterSeconds: 60, key: "nightly" }], BACKGROUND);
    expect(host.jobs.enqueue).toHaveBeenLastCalledWith(
      { pluginId: "broker-test", kind: "import", payload: null, profileId: null },
      60,
      "nightly",
    );

    await expect(ask("jobs.enqueue", ["export"])).rejects.toThrow("did not declare a job");
    await expect(ask("jobs.enqueue", ["import", "x".repeat(16_001)])).rejects.toThrow(
      "at most 16000 characters",
    );
    await expect(ask("jobs.enqueue", ["import", null, { profileId: "p2" }])).rejects.toThrow(
      "only act for the person using it",
    );
    await expect(ask("jobs.enqueue", ["import"], { kind: "nobody" })).rejects.toThrow(
      "nobody signed in to",
    );
    await expect(ask("jobs.enqueue", ["import"], ABOUT_P2)).rejects.toThrow(
      "only queue work for people who have used it",
    );
    await expect(
      ask("jobs.enqueue", ["import", null, { afterSeconds: 8 * 86_400 }]),
    ).rejects.toThrow();

    vi.mocked(host.jobs.waiting).mockResolvedValueOnce(500);

    await expect(ask("jobs.enqueue", ["import"])).rejects.toThrow("500 jobs waiting");
  });

  it("takes how far a job has got only from that job", async () => {
    const { ask, host } = build([]);

    await expect(ask("jobs.progress", [1, 10])).rejects.toThrow("Only a job");
    await expect(ask("jobs.progress", [1, 10], BACKGROUND)).rejects.toThrow("Only a job");

    expect(
      await ask("jobs.progress", [12, 10], { kind: "background", profileId: null, jobId: "j1" }),
    ).toBeNull();
    expect(host.jobs.progress).toHaveBeenLastCalledWith("j1", "Broker Test", 10, 10);
  });

  it("acts for nobody once the work a question belonged to has finished", async () => {
    const { ask } = build([{ kind: "viewing", access: "write" }]);

    await expect(ask("viewing.progress", ["p1"], null)).rejects.toThrow(
      "after the work it belonged to",
    );
  });

  it("hands over account tokens only for a declared provider and the right person", async () => {
    const without = build([]);

    await expect(without.ask("accounts.connection", ["p1", "anilist"])).rejects.toThrow("accounts");

    const { ask, tokensFor, store } = build([
      { kind: "network", hosts: ["anilist.co"] },
      {
        kind: "accounts",
        providers: [
          {
            id: "anilist",
            name: "AniList",
            authorizeUrl: "https://anilist.co/api/v2/oauth/authorize",
            tokenUrl: "https://anilist.co/api/v2/oauth/token",
            scopes: [],
            clientIdSetting: "clientId",
          },
        ],
      },
    ]);

    await expect(ask("accounts.connection", ["p1", "spotify"])).rejects.toThrow(
      "no account provider called spotify",
    );
    await expect(ask("accounts.connection", ["p9", "anilist"])).rejects.toThrow("person using it");
    expect(await ask("accounts.connection", ["p1", "anilist"])).toEqual({
      accessToken: "token",
      expiresAt: null,
      account: "me",
    });
    expect(tokensFor).toHaveBeenCalledWith("p1", "anilist");

    await store.saveConnection({
      pluginId: "broker-test",
      profileId: "p1",
      provider: "anilist",
      accessToken: "sealed",
      refreshToken: null,
      expiresAt: null,
      account: null,
    });
    await ask("accounts.disconnect", ["p1", "anilist"]);
    expect(await store.readConnection("broker-test", "p1", "anilist")).toBeNull();
  });

  it("keeps a secret per person, sealed, and only for the person it is kept for", async () => {
    await expect(build([]).ask("secrets.get", ["p1", "token"])).rejects.toThrow("storage");

    const { ask, store } = build([{ kind: "storage", quotaBytes: 4096 }]);

    expect(await ask("secrets.get", ["p1", "token"])).toBeNull();
    expect(await ask("secrets.set", ["p1", "token", "hunter2"])).toBeNull();
    expect(await store.readSecret("broker-test", "p1", "token")).toBe("sealed:hunter2");
    expect(await ask("secrets.get", ["p1", "token"])).toBe("hunter2");
    await expect(ask("secrets.get", ["p2", "token"])).rejects.toThrow("person using it");
    await expect(ask("secrets.get", ["p2", "token"], BACKGROUND)).rejects.toThrow("used it");

    await ask("secrets.delete", ["p1", "token"]);
    expect(await ask("secrets.get", ["p1", "token"])).toBeNull();
  });

  it("lists the keys of the secrets kept for a person", async () => {
    const { ask } = build([{ kind: "storage", quotaBytes: 4096 }]);

    await ask("secrets.set", ["p1", "token", "a"]);
    await ask("secrets.set", ["p1", "session", "b"]);

    expect(await ask("secrets.keys", ["p1"])).toEqual(["session", "token"]);
    await expect(ask("secrets.keys", ["p2"])).rejects.toThrow("person using it");
  });

  it("holds the limit when many secrets are set at once", async () => {
    const { ask } = build([{ kind: "storage", quotaBytes: 4096 }]);
    const settled = await Promise.allSettled(
      Array.from({ length: 40 }, (_, at) =>
        ask("secrets.set", ["p1", `key-${at.toString()}`, "v"]),
      ),
    );

    expect(settled.filter((one) => one.status === "fulfilled")).toHaveLength(32);
  });

  it("keeps at most thirty-two secrets for one person", async () => {
    const { ask } = build([{ kind: "storage", quotaBytes: 4096 }]);

    for (let at = 0; at < 32; at += 1) {
      await ask("secrets.set", ["p1", `key-${at.toString()}`, "value"]);
    }

    await expect(ask("secrets.set", ["p1", "one-more", "value"])).rejects.toThrow("32 secrets");
    expect(await ask("secrets.set", ["p1", "key-0", "replaced"])).toBeNull();
  });

  it("lists the people who have used the plugin, by name", async () => {
    const { ask, store } = build([]);

    await store.rememberProfile("broker-test", "p1");
    await store.rememberProfile("broker-test", "gone");

    expect(await ask("profiles.list", [])).toEqual([
      { id: "p1", name: "Profile p1", isChild: false },
    ]);
  });

  it("asks for things only with the requests permission", async () => {
    const without = build([]);

    await expect(without.ask("requests.searchCatalogue", ["x", "album"])).rejects.toThrow(
      "requests",
    );

    const { ask, host } = build([{ kind: "requests", access: "create" }]);

    expect(await ask("requests.searchCatalogue", ["Album", "album"])).toEqual([]);
    expect(await ask("requests.create", ["p1", { catalogueId: "mb-1", kind: "album" }])).toEqual({
      status: "made",
    });
    expect(host.requests.create).toHaveBeenCalledWith("p1", { catalogueId: "mb-1", kind: "album" });
    await expect(
      ask("requests.create", ["p2", { catalogueId: "mb-1", kind: "album" }]),
    ).rejects.toThrow("person using it");
  });

  it("finds a playlist’s missing albums only with both the requests and playlists permissions", async () => {
    const requestsOnly = build([{ kind: "requests", access: "create" }]);

    await expect(requestsOnly.ask("requests.missingAlbums", ["p1", "pl1"])).rejects.toThrow(
      "playlists",
    );

    const { ask, host } = build([
      { kind: "requests", access: "create" },
      { kind: "playlists", access: "read" },
    ]);

    expect(await ask("requests.missingAlbums", ["p1", "pl1"])).toEqual({
      isMatching: false,
      albums: [],
    });
    expect(host.requests.missingAlbums).toHaveBeenCalledWith("p1", "pl1");
    await expect(ask("requests.missingAlbums", ["p2", "pl1"])).rejects.toThrow("person using it");
  });

  it("reads playlists with read, and makes and fills them only with write", async () => {
    const reader = build([{ kind: "playlists", access: "read" }]);

    expect(await reader.ask("playlists.list", ["p1"])).toEqual([{ id: "pl1", name: "Mine" }]);
    expect(await reader.ask("playlists.read", ["p1", "pl1"])).toEqual({
      id: "pl1",
      name: "Mine",
      entries: [{ entryId: "e1", mediaId: "m1", missing: null }],
    });
    await expect(reader.ask("playlists.create", ["p1", { name: "New" }])).rejects.toThrow(
      "not write",
    );
    await expect(reader.ask("playlists.drop", ["p1", "pl1", "e1"])).rejects.toThrow("not write");

    const writer = build([{ kind: "playlists", access: "write" }]);

    expect(
      await writer.ask("playlists.create", ["p1", { name: "New", description: "Imported" }]),
    ).toEqual({
      id: "pl2",
    });
    expect(await writer.ask("playlists.create", ["p1", { name: "Bare" }])).toEqual({ id: "pl2" });
    await writer.ask("playlists.add", ["p1", "pl2", ["t1", "t2"]]);
    expect(writer.host.playlists.create).toHaveBeenCalledWith(AS_P1, {
      name: "New",
      description: "Imported",
    });
    expect(writer.host.playlists.create).toHaveBeenCalledWith(AS_P1, {
      name: "Bare",
      description: null,
    });
    expect(writer.host.playlists.add).toHaveBeenCalledWith(AS_P1, "pl2", ["t1", "t2"]);
    await writer.ask("playlists.add", [
      "p1",
      "pl2",
      [
        "t1",
        { title: " Low Tide ", artist: "Mara Quill" },
        { title: "X", artist: "Y", album: "Z" },
      ],
    ]);
    expect(writer.host.playlists.add).toHaveBeenLastCalledWith(AS_P1, "pl2", [
      "t1",
      { title: "Low Tide", artist: "Mara Quill", album: null, releaseId: null },
      { title: "X", artist: "Y", album: "Z", releaseId: null },
    ]);
    await expect(
      writer.ask("playlists.add", ["p1", "pl2", [{ title: "", artist: "Mara Quill" }]]),
    ).rejects.toThrow("could not read");
    expect(await writer.ask("playlists.drop", ["p1", "pl2", "e1"])).toBeNull();
    expect(writer.host.playlists.drop).toHaveBeenCalledWith(AS_P1, "pl2", "e1");
  });

  it("reaches playlists as the person, never as an administrator, with what they unlocked", async () => {
    const { ask, host, store } = build([{ kind: "playlists", access: "read" }]);
    const owner: BrokerScope = {
      ...VIEWER,
      isAdmin: true,
      reads: { ...AS_P1, isAdministrator: true, lockedLibraries: ["still-locked"] },
    };

    await ask("playlists.list", ["p1"], owner);
    expect(host.playlists.list).toHaveBeenLastCalledWith({
      ...AS_P1,
      lockedLibraries: ["still-locked"],
    });

    await store.rememberProfile("broker-test", "p2");
    await ask("playlists.list", ["p2"], BACKGROUND);
    expect(host.viewerOf).toHaveBeenLastCalledWith("p2");
    expect(host.playlists.list).toHaveBeenLastCalledWith(AS_P2_IN_THE_BACKGROUND);
  });

  it("sends notifications only with the notifications permission, signed with the plugin name", async () => {
    const without = build([]);

    await expect(
      without.ask("notifications.send", ["p1", { title: "Hi", body: "There" }]),
    ).rejects.toThrow("notifications");

    const { ask, host } = build([{ kind: "notifications" }]);

    await ask("notifications.send", ["p1", { title: "Hi", body: "There" }]);
    expect(host.notifications.send).toHaveBeenCalledWith("p1", {
      title: "Hi",
      body: "There",
      from: "Broker Test",
    });
  });

  it("passes on an error a service throws", async () => {
    const { ask, host } = build([{ kind: "library", access: "read" }]);

    vi.mocked(host.library.search).mockRejectedValueOnce(new Error("The library is busy."));

    await expect(ask("library.search", ["x"])).rejects.toThrow("The library is busy.");
  });

  it("sends only events the plugin declared, with the emits permission, a few a minute", async () => {
    const declared = { emits: [{ id: "imported", title: "A playlist was imported" }] };
    const { ask, host } = build([{ kind: "emits" }], declared);

    await ask("events.emit", ["imported", { songs: 12 }], BACKGROUND);

    expect(host.events.emit).toHaveBeenCalledWith({
      pluginId: "broker-test",
      pluginName: "Broker Test",
      name: "imported",
      title: "A playlist was imported",
      detail: { songs: 12 },
    });
    await expect(ask("events.emit", ["deleted"], BACKGROUND)).rejects.toThrow(
      "did not declare an event called deleted",
    );

    for (let sent = 1; sent < 30; sent += 1) {
      await ask("events.emit", ["imported"], BACKGROUND);
    }

    await expect(ask("events.emit", ["imported"], BACKGROUND)).rejects.toThrow("too many events");
    await expect(build([]).ask("events.emit", ["imported"], BACKGROUND)).rejects.toThrow();
  });

  it("keeps counting emitted events across a new sandbox for the same plugin", async () => {
    const declared = { emits: [{ id: "imported", title: "A playlist was imported" }] };
    const emitted: number[] = [];

    for (let sent = 0; sent < 30; sent += 1) {
      await build([{ kind: "emits" }], declared, emitted).ask(
        "events.emit",
        ["imported"],
        BACKGROUND,
      );
    }

    await expect(
      build([{ kind: "emits" }], declared, emitted).ask("events.emit", ["imported"], BACKGROUND),
    ).rejects.toThrow("too many events");
  });
  it("lists liked things with viewing read, and likes and stars only with write, for something the person can see", async () => {
    const reader = build([{ kind: "viewing", access: "read" }]);

    expect(await reader.ask("viewing.favourites", ["p1", "track"])).toEqual([]);
    await expect(reader.ask("viewing.favourite", ["p1", "m1", true])).rejects.toThrow("not write");
    await expect(reader.ask("viewing.rate", ["p1", "m1", 4])).rejects.toThrow("not write");

    const { ask, host } = build([{ kind: "viewing", access: "write" }]);

    expect(await ask("viewing.favourite", ["p1", "m1", true])).toEqual({ isKept: true });
    expect(await ask("viewing.rate", ["p1", "m1", null])).toEqual({ isKept: true });
    expect(host.viewing.favourite).toHaveBeenCalledWith(AS_P1, A_PLUGIN_MEDIA_FOR_TEST, true);
    expect(host.viewing.rate).toHaveBeenCalledWith(AS_P1, A_PLUGIN_MEDIA_FOR_TEST, null);
    await expect(ask("viewing.rate", ["p1", "m1", 6])).rejects.toThrow("could not read");
    await expect(ask("viewing.favourite", ["p2", "m1", true])).rejects.toThrow("person using it");

    vi.mocked(host.library.get).mockResolvedValueOnce(null);

    await expect(ask("viewing.favourite", ["p1", "hidden", true])).rejects.toThrow(
      "no such thing in their library",
    );
  });

  it("marks nothing watched or unwatched for something the person cannot see", async () => {
    const { ask, host } = build([{ kind: "viewing", access: "write" }]);

    vi.mocked(host.library.get).mockResolvedValueOnce(null);

    await expect(ask("viewing.markWatched", ["p1", "hidden"])).rejects.toThrow(
      "no such thing in their library",
    );

    vi.mocked(host.library.get).mockResolvedValueOnce(null);

    await expect(ask("viewing.markUnwatched", ["p1", "hidden"])).rejects.toThrow(
      "no such thing in their library",
    );
    expect(host.viewing.markWatched).not.toHaveBeenCalled();
    expect(host.viewing.markUnwatched).not.toHaveBeenCalled();
  });

  it("renames, empties and removes playlists only with playlists write", async () => {
    const reader = build([{ kind: "playlists", access: "read" }]);

    await expect(reader.ask("playlists.rename", ["p1", "pl1", { name: "X" }])).rejects.toThrow(
      "not write",
    );
    await expect(reader.ask("playlists.remove", ["p1", "pl1"])).rejects.toThrow("not write");
    await expect(reader.ask("playlists.dropMany", ["p1", "pl1", ["e1"]])).rejects.toThrow(
      "not write",
    );

    const { ask, host } = build([{ kind: "playlists", access: "write" }]);

    expect(await ask("playlists.rename", ["p1", "pl1", { name: " New " }])).toBeNull();
    expect(await ask("playlists.remove", ["p1", "pl1"])).toBeNull();
    expect(host.playlists.rename).toHaveBeenCalledWith(AS_P1, "pl1", {
      name: "New",
      description: null,
    });
    expect(host.playlists.remove).toHaveBeenCalledWith(AS_P1, "pl1");
    expect(await ask("playlists.dropMany", ["p1", "pl1", ["e1", "e2"]])).toBeNull();
    expect(host.playlists.dropMany).toHaveBeenCalledWith(AS_P1, "pl1", ["e1", "e2"]);
    await expect(
      ask("playlists.dropMany", ["p1", "pl1", Array.from({ length: 501 }, (_, at) => `e${at}`)]),
    ).rejects.toThrow("could not read");
  });

  it("reads music only with the library permission, as the person, with sensible defaults", async () => {
    await expect(build([]).ask("music.genres", [])).rejects.toThrow("library");

    const { ask, host } = build([{ kind: "library", access: "read" }]);

    await ask("music.albums", [{ order: "mostPlayed" }]);
    await ask("music.albums", [
      { order: "year", genre: "Folk", years: { from: 1990, to: 1980 }, offset: 4, limit: 9 },
    ]);
    await ask("music.genres", []);
    await ask("music.inGenre", ["Folk", null, { profileId: "p1" }]);
    await ask("music.lyrics", ["t1"]);
    await ask("music.similar", [["t1"]]);
    await ask("music.topSongs", ["ar1"]);

    expect(host.music.albums).toHaveBeenNthCalledWith(
      1,
      { order: "mostPlayed", genre: null, years: null, offset: 0, limit: 200 },
      AS_P1,
    );
    expect(host.music.albums).toHaveBeenNthCalledWith(
      2,
      { order: "year", genre: "Folk", years: { from: 1990, to: 1980 }, offset: 4, limit: 9 },
      AS_P1,
    );
    expect(host.music.genres).toHaveBeenCalledWith(AS_P1);
    expect(host.music.inGenre).toHaveBeenCalledWith("Folk", { offset: 0, limit: 200 }, AS_P1);
    expect(host.music.lyrics).toHaveBeenCalledWith("t1", AS_P1);
    expect(host.music.similar).toHaveBeenCalledWith(["t1"], 50, AS_P1);
    expect(host.music.topSongs).toHaveBeenCalledWith("ar1", AS_P1);
    await expect(ask("music.albums", [{ order: "loudest" }])).rejects.toThrow("could not read");
    await expect(ask("music.similar", [[]])).rejects.toThrow("could not read");
  });

  it("looks up at most five artists a minute that Valence doesn’t already know", async () => {
    const { ask, host } = build([{ kind: "library", access: "read" }]);
    const allowed: boolean[] = [];

    vi.mocked(host.music.aboutArtist).mockImplementation((_id, _viewer, mayLookUp) => {
      allowed.push(mayLookUp());

      return Promise.resolve(null);
    });

    for (let at = 0; at < 6; at += 1) {
      await ask("music.aboutArtist", ["ar1"]);
    }

    expect(allowed.filter(Boolean)).toHaveLength(5);
    expect(allowed.at(-1)).toBe(false);
  });

  it("keeps counting artists looked up across a new sandbox for the same plugin", async () => {
    const lookedUp = new Map<string, number[]>();
    const allowed: boolean[] = [];
    const lookingUp = () => {
      const made = build([{ kind: "library", access: "read" }], {}, [], lookedUp);

      vi.mocked(made.host.music.aboutArtist).mockImplementation((_id, _viewer, mayLookUp) => {
        allowed.push(mayLookUp());

        return Promise.resolve(null);
      });

      return made;
    };
    const first = lookingUp();

    for (let at = 0; at < 5; at += 1) {
      await first.ask("music.aboutArtist", ["ar1"]);
    }

    await lookingUp().ask("music.aboutArtist", ["ar1"]);

    expect(allowed.at(-1)).toBe(false);
  });

  it("counts a play of a song the person can see, at its time, within the last thirty days", async () => {
    const song = { ...A_PLUGIN_MEDIA_FOR_TEST, id: "t1", kind: "track" as const };

    await expect(
      build([{ kind: "viewing", access: "read" }]).ask("music.recordPlay", ["p1", "t1"]),
    ).rejects.toThrow("not write");

    const { ask, host } = build([{ kind: "viewing", access: "write" }]);
    const heard = new Date(Date.now() - 60_000).toISOString();

    vi.mocked(host.library.get).mockResolvedValue(song);

    expect(await ask("music.recordPlay", ["p1", "t1", heard])).toBeNull();
    expect(host.music.recordPlay).toHaveBeenCalledWith(
      "p1",
      { id: "t1", durationSeconds: 1440 },
      Date.parse(heard),
    );

    const before = Date.now();

    await ask("music.recordPlay", ["p1", "t1", new Date(Date.now() + 86_400_000).toISOString()]);
    await ask("music.recordPlay", ["p1", "t1", null]);

    for (const [, , atMs] of vi.mocked(host.music.recordPlay).mock.calls.slice(1)) {
      expect(atMs).toBeGreaterThanOrEqual(before);
      expect(atMs).toBeLessThanOrEqual(Date.now());
    }

    await expect(
      ask("music.recordPlay", ["p1", "t1", new Date(Date.now() - 31 * 86_400_000).toISOString()]),
    ).rejects.toThrow("30 days");

    vi.mocked(host.library.get).mockResolvedValue(A_PLUGIN_MEDIA_FOR_TEST);

    await expect(ask("music.recordPlay", ["p1", "m1"])).rejects.toThrow("Only a song");
  });

  it("says what an app is playing only while answering that app, as its app password", async () => {
    const app: BrokerScope = {
      ...VIEWER,
      app: { id: "pw1", label: "Phone app", profileName: "Sam" },
    };
    const { ask, host } = build([{ kind: "viewing", access: "write" }]);

    await ask("music.nowPlaying", ["p1", { trackId: "t1", client: " Feishin " }], app);
    await ask("music.nowPlaying", ["p1", { trackId: "t1", client: "" }], app);
    await ask("music.nowPlaying", ["p1", null], app);

    const answering = {
      appPasswordId: "pw1",
      accountId: "a1",
      profileId: "p1",
      profileName: "Sam",
    };

    expect(host.music.nowPlaying).toHaveBeenNthCalledWith(
      1,
      { ...answering, label: "Feishin" },
      "t1",
      AS_P1,
    );
    expect(host.music.nowPlaying).toHaveBeenNthCalledWith(
      2,
      { ...answering, label: "Phone app" },
      "t1",
      AS_P1,
    );
    expect(host.music.nowPlaying).toHaveBeenNthCalledWith(
      3,
      { ...answering, label: "Phone app" },
      null,
      AS_P1,
    );
    await expect(ask("music.nowPlaying", ["p1", null], VIEWER)).rejects.toThrow("app password");
    await expect(ask("music.nowPlaying", ["p1", null], ABOUT_P2)).rejects.toThrow("app password");
    await expect(ask("music.nowPlaying", ["p2", null], app)).rejects.toThrow("person using it");
  });
});

describe("the plugin broker, for a child", () => {
  const FOR_THE_CHILD: BrokerScope = { kind: "background", profileId: "child-1" };

  const LOOKED_AT_BY_THE_CHILD: BrokerScope = {
    ...VIEWER,
    profileId: "child-1",
    isChild: true,
    reads: { ...AS_P1, profileId: "child-1" },
  };

  const forChildren = (permissions: Permission[], isSuitable: boolean) =>
    build(permissions, {}, [], new Map(), isSuitable);

  it("acts in the background for a child only as a plugin that may serve them, and only once used", async () => {
    const suitable = forChildren([{ kind: "viewing", access: "write" }], true);

    await expect(
      suitable.ask("viewing.markWatched", ["child-1", "m1"], BACKGROUND),
    ).rejects.toThrow("people who have used it");

    await suitable.store.rememberProfile("broker-test", "child-1");
    await suitable.ask("viewing.markWatched", ["child-1", "m1"], BACKGROUND);

    expect(suitable.host.viewing.markWatched).toHaveBeenCalledOnce();

    await suitable.store.keepFromChild("broker-test", "child-1", true);

    await expect(
      suitable.ask("viewing.markWatched", ["child-1", "m1"], BACKGROUND),
    ).rejects.toThrow("people who have used it");
  });

  it("cannot act for a profile that used it before becoming a child’s", async () => {
    const silent = forChildren([{ kind: "viewing", access: "write" }], false);

    await silent.store.rememberProfile("broker-test", "child-1");

    await expect(silent.ask("viewing.markWatched", ["child-1", "m1"], BACKGROUND)).rejects.toThrow(
      "people who have used it",
    );
  });

  it("does not reach a child through hearing the whole household", async () => {
    const { ask, host } = forChildren(
      [{ kind: "viewing", access: "write", household: true }],
      true,
    );

    await expect(ask("viewing.markWatched", ["child-1", "m1"], FOR_THE_CHILD)).rejects.toThrow(
      "people who have used it",
    );
    expect(host.viewing.markWatched).not.toHaveBeenCalled();
  });

  it("lists a child without their name, and only to a plugin that may serve them", async () => {
    for (const isSuitable of [true, false]) {
      const { ask, store } = forChildren([], isSuitable);

      await store.rememberProfile("broker-test", "p1");
      await store.rememberProfile("broker-test", "child-1");

      expect(await ask("profiles.list", [], BACKGROUND)).toEqual([
        ...(isSuitable ? [{ id: "child-1", name: "", isChild: true }] : []),
        { id: "p1", name: "Profile p1", isChild: false },
      ]);
    }
  });

  it("has no outside account of a child’s, even one connected before", async () => {
    const { ask, store, tokensFor } = forChildren(
      [
        { kind: "network", hosts: ["anilist.co"] },
        {
          kind: "accounts",
          providers: [
            {
              id: "anilist",
              name: "AniList",
              authorizeUrl: "https://anilist.co/authorize",
              tokenUrl: "https://anilist.co/token",
              scopes: [],
              clientIdSetting: "clientId",
            },
          ],
        },
      ],
      true,
    );

    await store.rememberProfile("broker-test", "child-1");

    expect(
      await ask("accounts.connection", ["child-1", "anilist"], LOOKED_AT_BY_THE_CHILD),
    ).toBeNull();
    expect(await ask("accounts.connection", ["child-1", "anilist"], BACKGROUND)).toBeNull();
    expect(tokensFor).not.toHaveBeenCalled();
  });

  it("will not search what could be requested for a child", async () => {
    const { ask, host, store } = forChildren([{ kind: "requests", access: "create" }], true);

    await store.rememberProfile("broker-test", "child-1");

    for (const scope of [LOOKED_AT_BY_THE_CHILD, FOR_THE_CHILD]) {
      await expect(ask("requests.searchCatalogue", ["a film", "film"], scope)).rejects.toThrow(
        "may not search the catalogue for a child",
      );
    }

    expect(host.requests.searchCatalogue).not.toHaveBeenCalled();
  });
});
