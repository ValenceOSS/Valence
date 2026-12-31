import { describe, expect, it } from "vitest";
import { z } from "zod";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import { aFakeClient } from "@ValenceRequests/testing/aFakeClient";
import { createTransmissionAdapter } from "@ValenceRequests/downloads/createTransmissionAdapter";
import type { FakeRequest } from "@ValenceRequests/testing/aFakeClient";
import type { ClientSettings } from "@ValenceRequests/downloads/DownloadClientAdapter";

const SETTINGS: ClientSettings = {
  name: "Transmission",
  url: "http://transmission:9091",
  username: "",
  password: "",
  apiKey: "",
  categories: ["valence"],
};

const HASH = "c12fe1c06bba254a9dc9f519b335aa7c1367a88a";

const RpcSchema = z.object({
  method: z.string(),
  arguments: z.record(z.string(), JsonValueSchema),
});

/**
 * What an RPC call asked.
 */
const rpcOf = (request: FakeRequest | undefined) =>
  RpcSchema.parse(JSON.parse(typeof request?.body === "string" ? request.body : "{}"));

/**
 * A Transmission that insists on its session id, then answers each method as told.
 */
const aTransmission = (answers: Record<string, object>, result = "success") =>
  aFakeClient({
    "POST /transmission/rpc": (request) => {
      if (request.headers["x-transmission-session-id"] !== "session-1") {
        return new Response("", {
          status: 409,
          headers: { "x-transmission-session-id": "session-1" },
        });
      }

      return Response.json({ result, arguments: answers[rpcOf(request).method] ?? {} });
    },
  });

const TORRENT = {
  hashString: HASH.toUpperCase(),
  name: "Dune",
  status: 4,
  error: 0,
  errorString: "",
  percentDone: 0.5,
  sizeWhenDone: 1000,
  leftUntilDone: 500,
  rateDownload: 200,
  rateUpload: 10,
  eta: 3,
  peersSendingToUs: 4,
  peersGettingFromUs: 1,
  labels: ["valence"],
  downloadDir: "/downloads/valence/",
};

describe("createTransmissionAdapter", () => {
  it("fetches a session id, then asks again with it", async () => {
    const { fetch, asked } = aTransmission({ "session-get": { version: "4.0.6" } });

    expect(await createTransmissionAdapter(SETTINGS, fetch).version()).toBe("4.0.6");
    expect(asked).toHaveLength(2);
  });

  it("finds the RPC from the address of its web page, or from its own address", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /transmission/rpc": () =>
        Response.json({ result: "success", arguments: { version: "3.00" } }),
    });

    await createTransmissionAdapter(
      { ...SETTINGS, url: "http://transmission:9091/transmission/web/" },
      fetch,
    ).version();
    await createTransmissionAdapter(
      { ...SETTINGS, url: "http://transmission:9091/transmission/rpc" },
      fetch,
    ).version();

    expect(asked.map((request) => request.url.pathname)).toEqual([
      "/transmission/rpc",
      "/transmission/rpc",
    ]);
  });

  it("logs in with the username and password where it has them", async () => {
    const { fetch, asked } = aFakeClient({
      "POST /transmission/rpc": (request) =>
        request.headers["authorization"] === `Basic ${Buffer.from("me:pw").toString("base64")}`
          ? Response.json({ result: "success", arguments: { version: "4.0.6" } })
          : new Response("", { status: 401 }),
    });

    await createTransmissionAdapter(
      { ...SETTINGS, username: "me", password: "pw" },
      fetch,
    ).version();

    expect(asked).toHaveLength(1);
    await expect(createTransmissionAdapter(SETTINGS, fetch).version()).rejects.toThrow(
      "Transmission rejected the username or password",
    );
    await expect(createTransmissionAdapter(SETTINGS, fetch).version()).rejects.toMatchObject({
      problemCode: "DownloadClientLoginRefused",
    });
  });

  it("says what went wrong where Transmission says so", async () => {
    await expect(
      createTransmissionAdapter(SETTINGS, aTransmission({}, "duplicate torrent").fetch).version(),
    ).rejects.toThrow("Transmission said: duplicate torrent");

    const broken = aFakeClient({
      "POST /transmission/rpc": () => new Response("", { status: 500 }),
    });

    await expect(createTransmissionAdapter(SETTINGS, broken.fetch).version()).rejects.toThrow(
      "Transmission returned 500",
    );
  });

  it("refuses a release found on Soulseek, which it cannot fetch", async () => {
    await expect(
      createTransmissionAdapter(SETTINGS, aTransmission({}).fetch).add(
        { kind: "found", ref: "user/Homogenic" },
        "Homogenic",
        "valence",
      ),
    ).rejects.toThrow("can’t take Soulseek releases");
  });

  it("adds a magnet link and labels it, naming it by its hash", async () => {
    const { fetch, asked } = aTransmission({
      "torrent-add": { "torrent-added": { hashString: HASH.toUpperCase(), id: 1, name: "Dune" } },
    });

    expect(
      await createTransmissionAdapter(SETTINGS, fetch).add(
        { kind: "magnet", url: "magnet:?xt=urn:btih:x" },
        "Dune",
        "valence",
      ),
    ).toBe(HASH);

    const calls = asked
      .filter((request) => request.headers["x-transmission-session-id"] === "session-1")
      .map(rpcOf);

    expect(calls[0]?.arguments).toEqual({ filename: "magnet:?xt=urn:btih:x" });
    expect(calls[1]).toEqual({
      method: "torrent-set",
      arguments: { ids: [HASH], labels: ["valence"] },
    });
  });

  it("adds a torrent file it already had, as the one it had", async () => {
    const { fetch, asked } = aTransmission({
      "torrent-add": { "torrent-duplicate": { hashString: HASH } },
    });

    expect(
      await createTransmissionAdapter(SETTINGS, fetch).add(
        { kind: "torrent", bytes: new TextEncoder().encode("d4:infode") },
        "Dune",
        "valence",
      ),
    ).toBe(HASH);
    expect(rpcOf(asked[1]).arguments["metainfo"]).toBe(Buffer.from("d4:infode").toString("base64"));
  });

  it("refuses an NZB", async () => {
    await expect(
      createTransmissionAdapter(SETTINGS, aFakeClient({}).fetch).add(
        { kind: "nzb", bytes: new Uint8Array() },
        "Dune",
        "valence",
      ),
    ).rejects.toThrow("accepts torrents, not NZBs");
  });

  it("lists only the torrents with its label, reading what each is doing", async () => {
    const { fetch } = aTransmission({
      "torrent-get": {
        torrents: [
          TORRENT,
          { ...TORRENT, hashString: "other", labels: [] },
          { ...TORRENT, hashString: "b", status: 4, rateDownload: 0, peersSendingToUs: 0 },
          { ...TORRENT, hashString: "c", status: 0 },
          { ...TORRENT, hashString: "d", status: 6, percentDone: 1, eta: -1 },
          { ...TORRENT, hashString: "e", status: 2 },
          { ...TORRENT, hashString: "f", status: 3 },
          { ...TORRENT, hashString: "g", error: 3, errorString: "No data found!" },
          { ...TORRENT, hashString: "h", error: 2, errorString: "Tracker gone" },
        ],
      },
    });

    const listed = await createTransmissionAdapter(SETTINGS, fetch).list();

    expect(listed[0]).toEqual({
      remoteId: HASH,
      title: "Dune",
      state: "downloading",
      problem: null,
      progress: 0.5,
      sizeBytes: 1000,
      doneBytes: 500,
      downloadBytesPerSecond: 200,
      uploadBytesPerSecond: 10,
      secondsLeft: 3,
      seeds: 4,
      peers: 1,
      uploadedBytes: null,
      seedingSeconds: null,
      path: "/downloads/valence/Dune",
    });
    expect(listed.map((torrent) => [torrent.remoteId, torrent.state])).toEqual([
      [HASH, "downloading"],
      ["b", "stalled"],
      ["c", "paused"],
      ["d", "done"],
      ["e", "processing"],
      ["f", "queued"],
      ["g", "failed"],
      ["h", "downloading"],
    ]);
    expect(listed[6]?.problem).toEqual("No data found!");
    expect(listed[7]?.problem).toEqual("Tracker gone");
  });

  it("reads a magnet still fetching its metadata as that, with no size yet", async () => {
    const { fetch } = aTransmission({
      "torrent-get": {
        torrents: [
          {
            ...TORRENT,
            status: 4,
            metadataPercentComplete: 0,
            sizeWhenDone: 0,
            leftUntilDone: 0,
            rateDownload: 0,
            peersSendingToUs: 0,
          },
        ],
      },
    });

    const [dune] = await createTransmissionAdapter(SETTINGS, fetch).list();

    expect(dune?.state).toBe("metadata");
    expect(dune?.sizeBytes).toBeNull();
  });

  it("lists a torrent carrying any of its labels", async () => {
    const { fetch } = aTransmission({
      "torrent-get": {
        torrents: [
          { ...TORRENT, labels: ["valence-series"] },
          { ...TORRENT, hashString: "other", labels: ["films"] },
        ],
      },
    });

    const listed = await createTransmissionAdapter(
      { ...SETTINGS, categories: ["valence-films", "valence-series"] },
      fetch,
    ).list();

    expect(listed.map((item) => item.remoteId)).toEqual([HASH]);
  });

  it("reads how fast it is going altogether", async () => {
    const { fetch } = aTransmission({ "session-stats": { downloadSpeed: 700, uploadSpeed: 30 } });

    expect(await createTransmissionAdapter(SETTINGS, fetch).speeds()).toEqual({
      downloadBytesPerSecond: 700,
      uploadBytesPerSecond: 30,
    });
  });

  it("stops, starts and removes a torrent by its hash", async () => {
    const { fetch, asked } = aTransmission({});
    const adapter = createTransmissionAdapter(SETTINGS, fetch);

    await adapter.pause(HASH);
    await adapter.resume(HASH);
    await adapter.remove(HASH, true);

    expect(
      asked
        .filter((request) => request.headers["x-transmission-session-id"] === "session-1")
        .map(rpcOf),
    ).toEqual([
      { method: "torrent-stop", arguments: { ids: [HASH] } },
      { method: "torrent-start", arguments: { ids: [HASH] } },
      { method: "torrent-remove", arguments: { ids: [HASH], "delete-local-data": true } },
    ]);
  });

  it("lays a torrent out by its pieces, each file where it starts and whether it is fetched", async () => {
    const { fetch } = aTransmission({
      "torrent-get": {
        torrents: [
          {
            pieceSize: 1_048_576,
            files: [
              { name: "Pack/Episode 1.mkv", length: 1000 },
              { name: "Pack/Episode 2.mkv", length: 3000 },
            ],
            wanted: [true, false],
          },
        ],
      },
    });

    expect(await createTransmissionAdapter(SETTINGS, fetch).layout?.(HASH)).toEqual({
      pieceBytes: 1_048_576,
      files: [
        { name: "Pack/Episode 1.mkv", offsetBytes: 0, sizeBytes: 1000, isWanted: true },
        { name: "Pack/Episode 2.mkv", offsetBytes: 1000, sizeBytes: 3000, isWanted: false },
      ],
    });
  });

  it("asks Transmission to check a torrent again", async () => {
    const { fetch, asked } = aTransmission({ "torrent-verify": {} });

    await createTransmissionAdapter(SETTINGS, fetch).recheck?.(HASH);

    expect(
      asked
        .filter((request) => request.headers["x-transmission-session-id"] === "session-1")
        .map(rpcOf),
    ).toEqual([{ method: "torrent-verify", arguments: { ids: [HASH] } }]);
  });

  it("lists a torrent’s files once it knows them, and leaves out the ones asked", async () => {
    const { fetch, asked } = aTransmission({
      "torrent-get": { torrents: [{ files: [{ name: "Dune/Dune.mkv" }, { name: "Dune/a.txt" }] }] },
    });
    const adapter = createTransmissionAdapter(SETTINGS, fetch);

    expect(await adapter.files?.(HASH)).toEqual([
      { index: 0, name: "Dune/Dune.mkv" },
      { index: 1, name: "Dune/a.txt" },
    ]);

    await adapter.skip?.(HASH, [1]);
    await adapter.skip?.(HASH, []);
    await adapter.want?.(HASH, [0]);
    await adapter.want?.(HASH, []);

    expect(
      asked
        .filter((request) => request.headers["x-transmission-session-id"] === "session-1")
        .map(rpcOf),
    ).toEqual([
      { method: "torrent-get", arguments: { ids: [HASH], fields: ["files"] } },
      { method: "torrent-set", arguments: { ids: [HASH], "files-unwanted": [1] } },
      { method: "torrent-set", arguments: { ids: [HASH], "files-wanted": [0] } },
    ]);
  });

  it("knows no files for a magnet link still fetching what it holds", async () => {
    const { fetch } = aTransmission({ "torrent-get": { torrents: [{ files: [] }] } });

    expect(await createTransmissionAdapter(SETTINGS, fetch).files?.(HASH)).toBeNull();
  });

  it("refuses a magnet link that carries a second address", async () => {
    const { fetch, asked } = aTransmission({
      "torrent-add": { "torrent-added": { hashString: HASH.toUpperCase(), id: 1, name: "Dune" } },
    });

    await expect(
      createTransmissionAdapter(SETTINGS, fetch).add(
        { kind: "magnet", url: "magnet:?xt=urn:btih:x\nhttp://10.0.0.5/x" },
        "Dune",
        "valence",
      ),
    ).rejects.toThrow();
    expect(asked.some((request) => rpcOf(request).method === "torrent-add")).toBe(false);
  });
});
