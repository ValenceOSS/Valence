import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { GIVE_UP_DEFAULTS } from "@ValenceContracts/schemas/GiveUpRules";
import { describe, expect, it, vi } from "vitest";
import { createRequestsClient } from "./createRequestsClient";
import { SOLVER_NOT_USED } from "@ValenceContracts/schemas/Requests";
import type { DownloadStreamFrame } from "@ValenceContracts/schemas/DownloadQueue";
import type { Release } from "@ValenceContracts/schemas/Indexer";

const A_SECRET = "a-secret-long-enough-to-be-worth-keeping";

const A_STATUS = {
  version: "0.4.0",
  vpn: {
    isConfigured: false,
    isUp: null,
    publicAddress: null,
    country: null,
    checkedAt: null,
    problem: null,
    problemCode: null,
  },
  indexers: { total: 0, enabled: 0, failing: [] },
  solver: SOLVER_NOT_USED,
  fetchesSongs: false,
};

/**
 * The service, answering the one way asked.
 */
const answering = (status: number, body: object) =>
  vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

const DID_NOT_ANSWER = "server.requests.requestsClient.addressDidNotAnswer";

describe("createRequestsClient", () => {
  it("reads what the service says about itself, presenting the secret", async () => {
    const fetch = answering(200, A_STATUS);
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch,
    });

    expect(await client.readStatus()).toEqual({ kind: "answered", status: A_STATUS });
    expect(fetch).toHaveBeenCalledWith(
      "http://requests:8421/api/status",
      expect.objectContaining({ headers: { Authorization: `Bearer ${A_SECRET}` } }),
    );
  });

  it("reads what the service costs in memory and processor", async () => {
    const fetch = answering(200, { bytes: 3_200_000_000, cpuPercent: 42.5 });
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch,
    });

    expect(await client.readUse()).toEqual({ bytes: 3_200_000_000, cpuPercent: 42.5 });
    expect(fetch).toHaveBeenCalledWith("http://requests:8421/api/memory", expect.anything());
  });

  it("reads no processor figure from a service too old to give one", async () => {
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch: answering(200, { bytes: 3_200_000_000 }),
    });

    expect(await client.readUse()).toEqual({ bytes: 3_200_000_000, cpuPercent: null });
  });

  it("knows nothing about what it costs when the service cannot say, or is too old to", async () => {
    const make = (fetch: ReturnType<typeof answering>) =>
      createRequestsClient({ address: "http://requests:8421", secret: A_SECRET, fetch });

    expect(await make(answering(404, {})).readUse()).toBeNull();
    expect(await make(answering(500, {})).readUse()).toBeNull();
    expect(await make(answering(200, { bytes: "lots" })).readUse()).toBeNull();
  });

  it("says when the secrets do not match", async () => {
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch: answering(401, {}),
    });

    expect(await client.readStatus()).toEqual({
      kind: "silent",
      reason:
        "http://requests:8421 rejected the secret. REQUESTS_SECRET must match on both servers",

      problemCode: "RequestsSecretRefused",
    });
  });

  it("says what any other failure answered", async () => {
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch: answering(502, {}),
    });

    expect(await client.readStatus()).toEqual({
      kind: "silent",
      reason: "http://requests:8421 returned 502",

      problemCode: "RequestsUnreachable",
    });
  });

  it("says when something else is answering at that address", async () => {
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch: answering(200, { hello: "world" }),
    });

    expect(await client.readStatus()).toEqual({
      kind: "silent",
      reason: "http://requests:8421 responded, but it isn’t the requests service",

      problemCode: "RequestsUnreachable",
    });
  });

  it("says when nothing answers at all", async () => {
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch: () => Promise.reject(new Error("connect ECONNREFUSED")),
    });

    expect(await client.readStatus()).toEqual({
      kind: "silent",
      reason: "http://requests:8421 didn’t respond",

      problemCode: "RequestsUnreachable",
    });
  });

  describe("connected apps", () => {
    const AN_APP = {
      id: "3f0e8a52-7b1c-4d2e-9f3a-5b6c7d8e9f01",
      name: "Radarr",
      kind: "radarr",
      url: "http://radarr:7878",
      hasApiKey: true,
      remotePath: "",
      localPath: "",
      isEnabled: true,
      isWorking: true,
      version: "5.14.0.9383",
      lastCheckedAt: "2026-10-01T00:00:00.000Z",
      lastProblem: null,
      lastProblemCode: null,
      createdAt: "2026-09-30T00:00:00.000Z",
      updatedAt: "2026-09-30T00:00:00.000Z",
    };

    const A_TEST = { isWorking: true, problem: null, problemCode: null, version: "5.14.0.9383" };

    const A_DRAFT = { name: "Radarr", kind: "radarr" as const, url: "http://radarr:7878" };

    /**
     * A client over a service that answers the one way, and what it was asked.
     */
    const aClient = (status: number, body: object | null) => {
      const fetch = vi.fn<
        (url: string, init: { method?: string; body?: string }) => Promise<Response>
      >(() =>
        Promise.resolve(new Response(body === null ? null : JSON.stringify(body), { status })),
      );

      return {
        fetch,
        client: createRequestsClient({ address: "http://requests:8421", secret: A_SECRET, fetch }),
        asked: () => fetch.mock.calls.map(([url, init]) => [init.method, url]),
      };
    };

    it("lists, adds, changes and removes apps", async () => {
      const listing = aClient(200, [AN_APP]);
      const adding = aClient(201, AN_APP);
      const removing = aClient(204, null);

      expect(await listing.client.listArrApps()).toEqual({ kind: "answered", value: [AN_APP] });
      expect(await adding.client.addArrApp(A_DRAFT)).toEqual({ kind: "answered", value: AN_APP });
      expect(await adding.client.changeArrApp(AN_APP.id, { name: "Films" })).toEqual({
        kind: "answered",
        value: AN_APP,
      });
      expect(await removing.client.removeArrApp(AN_APP.id)).toEqual({
        kind: "answered",
        value: null,
      });
      expect(adding.asked()).toEqual([
        ["POST", "http://requests:8421/api/arr-apps"],
        ["PATCH", `http://requests:8421/api/arr-apps/${AN_APP.id}`],
      ]);
      expect(removing.asked()).toEqual([
        ["DELETE", `http://requests:8421/api/arr-apps/${AN_APP.id}`],
      ]);
    });

    it("tests and tries apps", async () => {
      const { client, asked } = aClient(200, A_TEST);

      expect(await client.testArrApp(AN_APP.id)).toEqual({ kind: "answered", value: A_TEST });
      expect(await client.tryArrApp(A_DRAFT)).toEqual({ kind: "answered", value: A_TEST });
      expect(await client.tryArrApp(A_DRAFT, AN_APP.id)).toEqual({
        kind: "answered",
        value: A_TEST,
      });
      expect(asked()).toEqual([
        ["POST", `http://requests:8421/api/arr-apps/${AN_APP.id}/test`],
        ["POST", "http://requests:8421/api/arr-apps/try"],
        ["POST", `http://requests:8421/api/arr-apps/${AN_APP.id}/try`],
      ]);
    });

    it("reads an app’s choices, the queues, and brings Prowlarr’s indexers in", async () => {
      const choices = {
        rootFolders: [],
        qualityProfiles: [{ id: 4, name: "HD" }],
        metadataProfiles: [],
      };
      const queue = { apps: [], items: [] };
      const imported = { added: 1, updated: 2, removed: 3, unchanged: 4 };

      expect(await aClient(200, choices).client.arrAppChoices(AN_APP.id)).toEqual({
        kind: "answered",
        value: choices,
      });
      expect(await aClient(200, queue).client.arrQueue()).toEqual({
        kind: "answered",
        value: queue,
      });
      expect(await aClient(200, imported).client.importArrIndexers(AN_APP.id)).toEqual({
        kind: "answered",
        value: imported,
      });
    });

    it("asks the service to plan and to bring in a Radarr and Sonarr setup", async () => {
      const order = {
        sources: [{ kind: "radarr" as const, url: "http://radarr:7878", apiKey: "key" }],
        pathMappings: [],
        secrets: {},
        choices: {},
        libraries: [],
      };
      const plan = {
        sources: [],
        clients: [],
        indexers: [],
        prowlarr: null,
        profiles: [],
        libraries: [],
        unplacedFolders: [],
        wanted: { films: 0, series: 0, artists: 0, requests: 0, unaskable: 0 },
        secrets: [],
      };
      const applied = {
        clients: { added: 1, kept: 0 },
        indexers: { added: 0, kept: 0 },
        profiles: { added: 0, kept: 0 },
        apps: { added: 0, kept: 0 },
        prowlarr: null,
        libraries: [],
        wanted: [],
        problems: [],
      };
      const planning = aClient(200, plan);
      const applying = aClient(200, applied);

      expect(await planning.client.planArrImport(order)).toEqual({ kind: "answered", value: plan });
      expect(await applying.client.applyArrImport(order)).toEqual({
        kind: "answered",
        value: applied,
      });
      expect(planning.fetch.mock.calls[0]?.[0]).toBe("http://requests:8421/api/imports/arr/plan");
      expect(applying.fetch.mock.calls[0]?.[0]).toBe("http://requests:8421/api/imports/arr/apply");
      expect(applying.fetch.mock.calls[0]?.[1].body).toBe(JSON.stringify(order));
    });

    it("tells the service what the library now holds of a request", async () => {
      const { client, fetch } = aClient(400, { error: "No", code: null, values: {} });

      expect(
        await client.requestArrivedInLibrary(AN_APP.id, {
          mediaId: "dune",
          episodes: null,
          albums: null,
        }),
      ).toMatchObject({ kind: "refused", status: 400 });
      expect(fetch.mock.calls[0]?.[0]).toBe(
        `http://requests:8421/api/requests/${AN_APP.id}/arrivals`,
      );
      expect(fetch.mock.calls[0]?.[1].body).toBe(
        '{"mediaId":"dune","episodes":null,"albums":null}',
      );
    });

    it("tells the service a request’s item left the library, or became another", async () => {
      const { client, fetch } = aClient(400, { error: "No", code: null, values: {} });

      expect(await client.requestLeft(AN_APP.id, { mediaId: null })).toMatchObject({
        kind: "refused",
        status: 400,
      });
      expect(fetch.mock.calls[0]?.[0]).toBe(`http://requests:8421/api/requests/${AN_APP.id}/left`);
      expect(fetch.mock.calls[0]?.[1].body).toBe('{"mediaId":null}');
    });
  });

  describe("indexers and searching", () => {
    const AN_INDEXER = {
      id: "0f8fad5b-d9cb-469f-a165-70867728950e",
      name: "Jackett",
      kind: "torznab",
      url: "http://jackett:9117/",
      hasApiKey: true,
      definitionId: null,
      settings: {},
      secretsSet: [],
      privacy: null,
      removesWhenDone: null,
      seedSeconds: null,
      seedRatio: null,
      priority: 25,
      isEnabled: true,
      categories: [],
      requestsPerMinute: null,
      timeoutSeconds: 30,
      capabilities: null,
      failures: 0,
      lastProblem: null,
      lastProblemCode: null,
      lastFailedAt: null,
      turnedOffBecause: null,
      sourceAppId: null,
      sourceIndexerId: null,
      libraryIds: [],
      createdAt: "2026-09-19T00:00:00.000Z",
      updatedAt: "2026-09-19T00:00:00.000Z",
    };

    const A_TEST = {
      isWorking: true,
      problem: null,
      problemCode: null,
      capabilities: null,
      captcha: null,
    };

    const A_DRAFT = { name: "Jackett", kind: "torznab" as const, url: "http://jackett:9117/" };

    /**
     * A client over a service that answers the one way.
     */
    const aClient = (status: number, body: object | null) => {
      const fetch = vi.fn(() =>
        Promise.resolve(new Response(body === null ? null : JSON.stringify(body), { status })),
      );

      return {
        fetch,
        client: createRequestsClient({ address: "http://requests:8421", secret: A_SECRET, fetch }),
      };
    };

    it("lists the indexers", async () => {
      const { client, fetch } = aClient(200, [AN_INDEXER]);

      expect(await client.listIndexers()).toEqual({ kind: "answered", value: [AN_INDEXER] });
      expect(fetch).toHaveBeenCalledWith(
        "http://requests:8421/api/indexers",
        expect.objectContaining({ method: "GET" }),
      );
    });

    it("adds one, sending what to add", async () => {
      const { client, fetch } = aClient(201, AN_INDEXER);

      expect(await client.addIndexer(A_DRAFT)).toEqual({ kind: "answered", value: AN_INDEXER });
      expect(fetch).toHaveBeenCalledWith(
        "http://requests:8421/api/indexers",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify(A_DRAFT),
          headers: { Authorization: `Bearer ${A_SECRET}`, "content-type": "application/json" },
        }),
      );
    });

    it("changes one", async () => {
      const { client, fetch } = aClient(200, AN_INDEXER);

      expect((await client.changeIndexer(AN_INDEXER.id, { priority: 3 })).kind).toBe("answered");
      expect(fetch).toHaveBeenCalledWith(
        `http://requests:8421/api/indexers/${AN_INDEXER.id}`,
        expect.objectContaining({ method: "PATCH" }),
      );
    });

    it("removes one", async () => {
      const { client } = aClient(204, null);

      expect(await client.removeIndexer(AN_INDEXER.id)).toEqual({ kind: "answered", value: null });
    });

    it("tests one that is kept, and tries one that is not yet", async () => {
      const { client, fetch } = aClient(200, A_TEST);

      expect(await client.testIndexer(AN_INDEXER.id)).toEqual({ kind: "answered", value: A_TEST });
      expect(await client.tryIndexer(A_DRAFT)).toEqual({ kind: "answered", value: A_TEST });
      expect(await client.tryIndexer(A_DRAFT, AN_INDEXER.id)).toEqual({
        kind: "answered",
        value: A_TEST,
      });
      expect(fetch.mock.calls.map((call) => String(call.at(0)))).toEqual([
        `http://requests:8421/api/indexers/${AN_INDEXER.id}/test`,
        "http://requests:8421/api/indexers/try",
        `http://requests:8421/api/indexers/${AN_INDEXER.id}/try`,
      ]);
    });

    it("searches", async () => {
      const { client } = aClient(200, { releases: [], indexers: [] });

      expect(await client.search({ query: "dune" })).toEqual({
        kind: "answered",
        value: { releases: [], indexers: [], judgements: [], pickedId: null },
      });
    });

    it("passes on what the service said when it refused", async () => {
      const { client } = aClient(404, { error: "No such indexer." });

      expect(await client.testIndexer(AN_INDEXER.id)).toMatchObject({
        kind: "refused",
        status: 404,
        refusal: { error: "No such indexer." },
      });
    });

    it("still says it refused where the service gave no reason", async () => {
      const { client } = aClient(400, null);

      expect(await client.addIndexer(A_DRAFT)).toMatchObject({
        kind: "refused",
        status: 400,
        refusal: { error: "The requests service rejected that." },
      });
    });

    it("says the service is silent where it could not be heard", async () => {
      const { client } = aClient(503, {});

      expect(await client.listIndexers()).toEqual({
        kind: "silent",
        reason: "http://requests:8421 returned 503",

        problemCode: "RequestsUnreachable",
      });
    });

    it("says a status that was refused is a silent one", async () => {
      const { client } = aClient(404, { error: "Not here." });

      expect(await client.readStatus()).toEqual({
        kind: "silent",
        reason: "http://requests:8421 refused the status check",

        problemCode: "RequestsUnreachable",
      });
    });

    it("says something answered that was not the service, where it answered something else", async () => {
      const fetch = vi.fn(() => Promise.resolve(new Response("<html>", { status: 200 })));
      const client = createRequestsClient({
        address: "http://requests:8421",
        secret: A_SECRET,
        fetch,
      });

      expect(await client.listIndexers()).toEqual({
        kind: "silent",
        reason: "http://requests:8421 responded, but it isn’t the requests service",

        problemCode: "RequestsUnreachable",
      });
    });

    it("reads the catalogue, refreshes it, and describes one definition", async () => {
      const catalogue = {
        definitions: [],
        updatedAt: null,
        source: "Prowlarr/Indexers@master/definitions/v11",
        problem: null,
      };
      const { client, fetch } = aClient(200, catalogue);

      expect(await client.catalogue()).toEqual({ kind: "answered", value: catalogue });
      expect(await client.refreshCatalogue()).toEqual({ kind: "answered", value: catalogue });
      expect(fetch.mock.calls.map((call) => String(call.at(0)))).toEqual([
        "http://requests:8421/api/definitions",
        "http://requests:8421/api/definitions/refresh",
      ]);

      const detail = {
        id: "GeneralTracker",
        name: "GeneralTracker",
        description: "",
        language: "en-US",
        privacy: "public",
        protocol: "torrent",
        categories: [],
        links: ["https://general.example/"],
        settings: [],
        standardCategories: [],
        hasCaptcha: false,
        isBehindCloudflare: true,
      };

      expect(await aClient(200, detail).client.definition("GeneralTracker")).toEqual({
        kind: "answered",
        value: detail,
      });
    });

    it("fetches a release as a file, or as a magnet link", async () => {
      const fileFetch = vi.fn<(url: string, init: { body?: string }) => Promise<Response>>(() =>
        Promise.resolve(
          new Response(new Uint8Array([0x64]), {
            headers: { "content-type": "application/x-bittorrent" },
          }),
        ),
      );
      const file = createRequestsClient({
        address: "http://requests:8421",
        secret: A_SECRET,
        fetch: fileFetch,
      });

      expect(await file.download(AN_INDEXER.id, "https://x/1")).toEqual({
        kind: "answered",
        value: {
          kind: "file",
          bytes: new Uint8Array([0x64]),
          contentType: "application/x-bittorrent",
        },
      });
      expect(JSON.parse(String(fileFetch.mock.calls.at(0)?.[1].body))).toEqual({
        url: "https://x/1",
      });

      const magnet = createRequestsClient({
        address: "http://requests:8421",
        secret: A_SECRET,
        fetch: () =>
          Promise.resolve(
            new Response(JSON.stringify({ magnet: "magnet:?xt=urn:btih:A" }), {
              headers: { "content-type": "application/json" },
            }),
          ),
      });

      expect(await magnet.download(AN_INDEXER.id, "x")).toEqual({
        kind: "answered",
        value: { kind: "magnet", url: "magnet:?xt=urn:btih:A" },
      });
    });

    it("passes on why a release could not be fetched", async () => {
      expect(
        await aClient(404, { error: "No such indexer." }).client.download(AN_INDEXER.id, "x"),
      ).toMatchObject({
        kind: "refused",
        status: 404,
        refusal: { error: "No such indexer." },
      });
      expect(
        await aClient(502, { error: "The site returned 410" }).client.download(AN_INDEXER.id, "x"),
      ).toEqual({
        kind: "silent",
        reason: "The site returned 410",

        problemCode: "RequestsUnreachable",
      });
      expect(await aClient(500, null).client.download(AN_INDEXER.id, "x")).toEqual({
        kind: "silent",
        reason: "http://requests:8421 returned 500",

        problemCode: "RequestsUnreachable",
      });

      const offline = createRequestsClient({
        address: "http://requests:8421",
        secret: A_SECRET,
        fetch: () => Promise.reject(new TypeError("offline")),
      });

      expect(await offline.download(AN_INDEXER.id, "x")).toEqual({
        kind: "silent",
        reason: "http://requests:8421 didn’t respond",

        problemCode: "RequestsUnreachable",
      });
    });
  });
});

describe("createRequestsClient with download clients", () => {
  const A_CLIENT = {
    id: "0f8fad5b-d9cb-469f-a165-70867728950e",
    name: "qBittorrent",
    kind: "qbittorrent" as const,
    plugin: null,
    url: "http://qbittorrent:8080",
    username: "admin",
    hasPassword: true,
    hasApiKey: false,
    remotePath: "",
    localPath: "",
    categories: {
      movies: "valence-films",
      shows: "valence-series",
      music: "valence-music",
      books: "valence-books",
    },
    priority: 25,
    isEnabled: true,
    giveUpRules: {},
    createdAt: "2026-09-19T00:00:00.000Z",
    updatedAt: "2026-09-19T00:00:00.000Z",
  };

  const A_DOWNLOAD = {
    id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    clientId: A_CLIENT.id,
    clientName: "qBittorrent",
    protocol: "torrent" as const,
    libraryKind: "movies" as const,
    title: "Dune",
    indexerName: null,
    state: "queued" as const,
    phase: null,
    sharerQueue: null,
    canPause: true,
    problem: null,
    problemCode: null,
    progress: 0,
    sizeBytes: null,
    doneBytes: null,
    downloadBytesPerSecond: null,
    uploadBytesPerSecond: null,
    secondsLeft: null,
    seeds: null,
    peers: null,
    sentAt: "2026-09-19T00:00:00.000Z",
    finishedAt: null,
    filedInto: null,
    filingProblem: null,
    filingProblemCode: null,
    isForRequest: false,
    filing: null,
    filingProgress: null,
    wasPaused: false,
  };

  const A_QUEUE = { clients: [], downloads: [A_DOWNLOAD], checkedAt: null };

  const A_TEST = { isWorking: true, problem: null, problemCode: null, version: "v5.0.1" };

  const A_DRAFT = {
    name: "qBittorrent",
    kind: "qbittorrent" as const,
    url: "http://qbittorrent:8080",
  };

  /**
   * A client over a service that answers every call the one way.
   */
  const aClient = (status: number, body: object | null) => {
    const fetch = vi.fn((url: string, init: { method?: string }) => {
      void url;
      void init;

      return Promise.resolve(new Response(body === null ? null : JSON.stringify(body), { status }));
    });

    return {
      fetch,
      client: createRequestsClient({ address: "http://requests:8421", secret: A_SECRET, fetch }),
    };
  };

  /**
   * Where each call went, and how.
   */
  const addressed = (fetch: ReturnType<typeof aClient>["fetch"]) =>
    fetch.mock.calls.map(([url, init]) => `${init.method ?? "GET"} ${url}`);

  it("reads and changes when a download is given up on", async () => {
    const rules = { ...GIVE_UP_DEFAULTS, stalledMinutes: null };
    const { client, fetch } = aClient(200, rules);

    expect(await client.readGiveUpRules()).toEqual({ kind: "answered", value: rules });
    expect(await client.changeGiveUpRules(rules)).toEqual({ kind: "answered", value: rules });
    expect(addressed(fetch)).toEqual([
      "GET http://requests:8421/api/give-up-rules",
      "PUT http://requests:8421/api/give-up-rules",
    ]);
  });

  it("keeps, changes, tests and removes download clients", async () => {
    const listing = aClient(200, [A_CLIENT]);

    expect(await listing.client.listClients()).toEqual({ kind: "answered", value: [A_CLIENT] });

    const keeping = aClient(201, A_CLIENT);

    expect((await keeping.client.addClient(A_DRAFT)).kind).toBe("answered");
    expect((await keeping.client.changeClient(A_CLIENT.id, { priority: 3 })).kind).toBe("answered");

    const testing = aClient(200, A_TEST);

    expect(await testing.client.testClient(A_CLIENT.id)).toEqual({
      kind: "answered",
      value: A_TEST,
    });
    expect((await testing.client.tryClient(A_DRAFT)).kind).toBe("answered");
    expect((await testing.client.tryClient(A_DRAFT, A_CLIENT.id)).kind).toBe("answered");

    const removing = aClient(204, null);

    expect(await removing.client.removeClient(A_CLIENT.id)).toEqual({
      kind: "answered",
      value: null,
    });
    expect([
      ...addressed(keeping.fetch),
      ...addressed(testing.fetch),
      ...addressed(removing.fetch),
    ]).toEqual([
      "POST http://requests:8421/api/clients",
      `PATCH http://requests:8421/api/clients/${A_CLIENT.id}`,
      `POST http://requests:8421/api/clients/${A_CLIENT.id}/test`,
      "POST http://requests:8421/api/clients/try",
      `POST http://requests:8421/api/clients/${A_CLIENT.id}/try`,
      `DELETE http://requests:8421/api/clients/${A_CLIENT.id}`,
    ]);
  });

  it("reads the queue, sends a release, and acts on a download", async () => {
    expect(await aClient(200, A_QUEUE).client.downloads()).toEqual({
      kind: "answered",
      value: A_QUEUE,
    });

    const acting = aClient(200, A_DOWNLOAD);

    expect(
      (
        await acting.client.sendRelease({
          indexerId: A_CLIENT.id,
          url: "magnet:?",
          title: "Dune",
          protocol: "torrent",
          libraryKind: "movies",
        })
      ).kind,
    ).toBe("answered");
    expect((await acting.client.pauseDownload(A_DOWNLOAD.id)).kind).toBe("answered");
    expect((await acting.client.resumeDownload(A_DOWNLOAD.id)).kind).toBe("answered");

    const quiet = aClient(204, null);

    await quiet.client.removeDownload(A_DOWNLOAD.id, true);
    await quiet.client.removeDownload(A_DOWNLOAD.id, false);
    await quiet.client.watchDownloads(true);
    await quiet.client.acknowledgeDownloadEvents([1, 2]);

    expect([...addressed(acting.fetch), ...addressed(quiet.fetch)]).toEqual([
      "POST http://requests:8421/api/downloads",
      `POST http://requests:8421/api/downloads/${A_DOWNLOAD.id}/pause`,
      `POST http://requests:8421/api/downloads/${A_DOWNLOAD.id}/resume`,
      `DELETE http://requests:8421/api/downloads/${A_DOWNLOAD.id}?deleteData=true`,
      `DELETE http://requests:8421/api/downloads/${A_DOWNLOAD.id}?deleteData=false`,
      "POST http://requests:8421/api/downloads/watch",
      "POST http://requests:8421/api/downloads/events/ack",
    ]);
  });

  it("files a download into the library given", async () => {
    const { client, fetch } = aClient(200, A_DOWNLOAD);

    expect(
      (await client.fileDownload(A_DOWNLOAD.id, { id: "films", path: "/media/Films" })).kind,
    ).toBe("answered");
    expect(fetch.mock.calls[0]?.[0]).toBe(
      `http://requests:8421/api/downloads/${A_DOWNLOAD.id}/file`,
    );
  });

  it("passes on why a release was not sent", async () => {
    expect(
      await aClient(400, {
        error: "No torrent client is set up and turned on",
      }).client.sendRelease({
        indexerId: A_CLIENT.id,
        url: "magnet:?",
        title: "Dune",
        protocol: "torrent",
        libraryKind: "movies",
      }),
    ).toMatchObject({
      kind: "refused",
      status: 400,
      refusal: { error: "No torrent client is set up and turned on" },
    });
  });

  describe("streaming the queue", () => {
    /**
     * A service whose stream says what it is given, then ends.
     */
    const streaming = (said: string, status = 200) =>
      createRequestsClient({
        address: "http://requests:8421",
        secret: A_SECRET,
        fetch: () =>
          Promise.resolve(
            new Response(status === 200 ? said : null, {
              status,
              headers: { "content-type": "text/event-stream" },
            }),
          ),
      });

    it("hands on each frame of the stream, skipping what it cannot read", async () => {
      const heard: DownloadStreamFrame[] = [];
      const frame: DownloadStreamFrame = { kind: "queue", queue: A_QUEUE };

      expect(
        await streaming(
          `data: ${JSON.stringify(frame)}\n\ndata: not json\n\ndata: {"kind":"gossip"}\n\n`,
        ).streamDownloads((read) => heard.push(read), new AbortController().signal),
      ).toEqual("http://requests:8421 closed the download stream");
      expect(heard).toEqual([frame]);
    });

    it("says why the stream could not be followed", async () => {
      const signal = new AbortController().signal;

      expect(await streaming("", 401).streamDownloads(() => undefined, signal)).toEqual(
        "http://requests:8421 returned 401",
      );

      const offline = createRequestsClient({
        address: "http://requests:8421",
        secret: A_SECRET,
        fetch: () => Promise.reject(new TypeError("offline")),
      });

      expect(await offline.streamDownloads(() => undefined, signal)).toEqual(
        "http://requests:8421 didn’t respond",
      );

      const breaking = createRequestsClient({
        address: "http://requests:8421",
        secret: A_SECRET,
        fetch: () =>
          Promise.resolve(
            new Response(
              new ReadableStream({
                start: (controller) => {
                  controller.error(new Error("reset"));
                },
              }),
            ),
          ),
      });

      expect(await breaking.streamDownloads(() => undefined, signal)).toEqual(
        "http://requests:8421 stopped sending download updates",
      );
    });
  });
});

describe("createRequestsClient with quality profiles", () => {
  const PROFILE = {
    id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    name: "HD",
    kind: "video" as const,
    qualities: [],
    musicQualities: [],
    smallestMb: null,
    largestMb: null,
    preferredWords: [],
    requiredWords: [],
    bannedWords: [],
    formats: [],
    minFormatScore: 0,
    upgradeUntilFormatScore: null,
    isUpgrading: false,
    releaseWait: "digital",
    sizes: [],
    cutoff: null,
    upgradeUntilMusicQuality: null,
    libraryIds: [],
    preferredLanguage: null,
    animeAudio: "subbed",
    isDefault: false,
    isFallback: false,
    roleIds: [],
    accountIds: [],
    position: 0,
    createdAt: "2026-09-19T00:00:00.000Z",
    updatedAt: "2026-09-19T00:00:00.000Z",
  };

  /**
   * A client over a service that answers every call the one way.
   */
  const aClient = (status: number, body: object | null) => {
    const fetch = vi.fn((url: string, init: { method?: string }) => {
      void url;
      void init;

      return Promise.resolve(new Response(body === null ? null : JSON.stringify(body), { status }));
    });

    return {
      fetch,
      client: createRequestsClient({ address: "http://requests:8421", secret: A_SECRET, fetch }),
    };
  };

  it("lists, adds, changes and removes profiles", async () => {
    expect(await aClient(200, [PROFILE]).client.listProfiles()).toEqual({
      kind: "answered",
      value: [PROFILE],
    });

    const keeping = aClient(200, PROFILE);

    expect((await keeping.client.addProfile({ name: "HD", kind: "video" })).kind).toBe("answered");
    expect((await keeping.client.changeProfile(PROFILE.id, { name: "UHD" })).kind).toBe("answered");
    expect(await aClient(204, null).client.removeProfile(PROFILE.id)).toEqual({
      kind: "answered",
      value: null,
    });
    expect(keeping.fetch.mock.calls.map(([url, init]) => `${init.method ?? "GET"} ${url}`)).toEqual(
      [
        "POST http://requests:8421/api/profiles",
        `PATCH http://requests:8421/api/profiles/${PROFILE.id}`,
      ],
    );
  });
});

describe("createRequestsClient with requests for films and series", () => {
  const REQUEST = {
    id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    kind: "film" as const,
    tmdbId: 438631,
    musicBrainzId: null,
    openLibraryId: null,
    title: "Dune",
    artistName: null,
    year: 2021,
    overview: null,
    posterUrl: null,
    libraryId: "films",
    profileId: null,
    profileName: null,
    isPickedByHand: false,
    state: "wanted" as const,
    problem: null,
    problemCode: null,
    approval: "approved" as const,
    refusedBecause: null,
    requestedBy: { id: "someone", name: "Someone" },
    alsoAskedBy: [],
    origin: "asked",
    isFollowed: false,
    profileAsk: null,
    seasons: null,
    followsNewSeasons: false,
    releaseTypes: null,
    releaseDate: "2021-12-03",
    releaseDates: { theatrical: null, digital: null, physical: null },
    items: [],
    mediaId: null,
    createdAt: "2026-09-19T00:00:00.000Z",
    updatedAt: "2026-09-19T00:00:00.000Z",
  };

  /**
   * A client over a service that answers every call the one way.
   */
  const aClient = (status: number, body: object | null) => {
    const fetch = vi.fn((url: string, init: { method?: string; body?: string }) => {
      void url;
      void init;

      return Promise.resolve(new Response(body === null ? null : JSON.stringify(body), { status }));
    });

    return {
      fetch,
      client: createRequestsClient({ address: "http://requests:8421", secret: A_SECRET, fetch }),
    };
  };

  it("makes, reads and acts on requests, reading each answer as a request", async () => {
    const one = aClient(200, REQUEST);

    expect(await aClient(200, [REQUEST]).client.listRequests()).toEqual({
      kind: "answered",
      value: [REQUEST],
    });
    expect(
      await aClient(201, { request: REQUEST, isNew: true }).client.addRequest({
        kind: "film",
        tmdbId: 438631,
        libraryId: "films",
        libraryPath: "/media/Films",
        requestedBy: { id: "someone", name: "Someone" },
        isApproved: true,
        catalogue: { title: "Dune", year: 2021 },
      }),
    ).toEqual({ kind: "answered", value: { request: REQUEST, isNew: true } });

    for (const asked of [
      one.client.findRequest(REQUEST.id),
      one.client.changeRequest(REQUEST.id, { change: { isPickedByHand: true } }),
      one.client.approveRequest(REQUEST.id),
      one.client.refuseRequest(REQUEST.id, "No room"),
      one.client.retryRequest(REQUEST.id),
      one.client.fulfilRequest(REQUEST.id),
      one.client.updateRequestCatalogue(REQUEST.id, { catalogue: { title: "Dune", year: 2021 } }),
    ]) {
      expect((await asked).kind).toBe("answered");
    }

    expect(one.fetch.mock.calls.map(([url, init]) => `${init.method ?? "GET"} ${url}`)).toEqual([
      `GET http://requests:8421/api/requests/${REQUEST.id}`,
      `PATCH http://requests:8421/api/requests/${REQUEST.id}`,
      `POST http://requests:8421/api/requests/${REQUEST.id}/approve`,
      `POST http://requests:8421/api/requests/${REQUEST.id}/refuse`,
      `POST http://requests:8421/api/requests/${REQUEST.id}/retry`,
      `POST http://requests:8421/api/requests/${REQUEST.id}/fulfil`,
      `PUT http://requests:8421/api/requests/${REQUEST.id}/catalogue`,
    ]);
  });

  it("says how much of a request arriving made ready", async () => {
    const { client, fetch } = aClient(200, { request: REQUEST, newlyAvailable: 1 });

    expect(await client.requestArrived(REQUEST.id, "media-1")).toEqual({
      kind: "answered",
      value: { request: REQUEST, newlyAvailable: 1, versionsArrived: [] },
    });
    expect(fetch.mock.calls.map(([url, init]) => `${init.method ?? "GET"} ${url}`)).toEqual([
      `POST http://requests:8421/api/requests/${REQUEST.id}/arrived`,
    ]);
  });

  it("searches by hand for a request not yet made", async () => {
    const outcome = { releases: [], indexers: [], judgements: [], pickedId: null };
    const { client, fetch } = aClient(200, outcome);

    expect(
      await client.releasesForDraft({
        kind: "film",
        tmdbId: 438631,
        libraryId: "films",
        libraryPath: "/media/Films",
        requestedBy: { id: "someone", name: "Someone" },
        isApproved: true,
        catalogue: { title: "Dune", year: 2021 },
      }),
    ).toEqual({ kind: "answered", value: outcome });
    expect(fetch.mock.calls[0]?.[0]).toBe("http://requests:8421/api/requests/releases");
  });

  it("reads what a request has done", async () => {
    expect(
      await aClient(200, [
        { id: 1, at: "2026-09-19T00:00:00.000Z", message: verbatimMessage("Searched for it.") },
      ]).client.requestLog(REQUEST.id),
    ).toMatchObject({ kind: "answered", value: [{ message: "Searched for it." }] });
  });

  it("reads what a request is doing right now", async () => {
    const searching = {
      stage: "search",
      startedAt: "2026-09-19T00:00:00.000Z",
      indexers: [{ name: "TorrentGalaxy", state: "asking", found: 0 }],
    };
    const { client, fetch } = aClient(200, searching);

    expect(await client.requestNow(REQUEST.id)).toEqual({ kind: "answered", value: searching });
    expect(fetch.mock.calls[0]?.[0]).toBe(`http://requests:8421/api/requests/${REQUEST.id}/now`);
  });

  it("searches for a request by hand, sends a pick, and removes one", async () => {
    const outcome = { releases: [], indexers: [], judgements: [], pickedId: null };

    expect(await aClient(200, outcome).client.requestReleases(REQUEST.id)).toEqual({
      kind: "answered",
      value: outcome,
    });
    expect(
      (
        await aClient(400, { error: "The film is already downloading" }).client.pickRelease(
          REQUEST.id,
          {
            id: "x",
            title: "Dune.2021.1080p.WEB-DL",
            indexerId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
            indexerName: "Jackett",
            protocol: "torrent",
            sizeBytes: null,
            seeders: 1,
            leechers: 0,
            grabs: null,
            publishedAt: null,
            categories: [],
            downloadUrl: null,
            magnetUrl: "magnet:?xt=urn:btih:abc",
            infoUrl: null,
            infoHash: null,
            downloadFactor: null,
            uploadFactor: null,
            minimumRatio: null,
            minimumSeedSeconds: null,
          },
        )
      ).kind,
    ).toBe("refused");
    expect((await aClient(204, null).client.removeRequest(REQUEST.id)).kind).toBe("answered");
  });

  it("waits longer than for an ordinary answer while a request is removed or its files change", async () => {
    const fetch = vi.fn(
      (_url: string, { signal }: { signal: AbortSignal }) =>
        new Promise<Response>((resolve, reject) => {
          const answer = setTimeout(() => {
            resolve(new Response(null, { status: 204 }));
          }, 60);

          signal.addEventListener("abort", () => {
            clearTimeout(answer);
            reject(new Error("Gave up"));
          });
        }),
    );
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch,
      timeoutMs: 10,
    });
    const slowly = await Promise.all([
      client.removeRequest(REQUEST.id),
      client.requestLeft(REQUEST.id, { mediaId: null }).catch(() => null),
      client.leaveRequest(REQUEST.id, "someone", null),
    ]);

    expect(slowly[0]).toEqual({ kind: "answered", value: null });
    expect(slowly[1]).not.toMatchObject({ reason: { code: DID_NOT_ANSWER } });
    expect(slowly[2]).toMatchObject({ kind: "silent", reason: { code: DID_NOT_ANSWER } });
  });

  it("lists a handed-off request’s releases from its app, and sends a pick there", async () => {
    const outcome = { releases: [], indexers: [], judgements: [], pickedId: null };
    const listing = aClient(200, outcome);
    const picking = aClient(200, REQUEST);
    const release = {
      id: "2:abc",
      title: "Dune.2021.1080p.WEB-DL",
      indexerId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      indexerName: "An Indexer",
      protocol: "torrent",
      sizeBytes: null,
      seeders: 1,
      leechers: 0,
      grabs: null,
      publishedAt: null,
      categories: [],
      downloadUrl: null,
      magnetUrl: null,
      infoUrl: null,
      infoHash: null,
      downloadFactor: null,
      uploadFactor: null,
      minimumRatio: null,
      minimumSeedSeconds: null,
    } satisfies Release;

    expect(await listing.client.handOffReleases(REQUEST.id)).toEqual({
      kind: "answered",
      value: outcome,
    });
    expect(listing.fetch.mock.calls[0]?.[0]).toBe(
      `http://requests:8421/api/requests/${REQUEST.id}/hand-off/releases`,
    );
    expect((await picking.client.handOffPick(REQUEST.id, release)).kind).toBe("answered");
    expect(picking.fetch.mock.calls[0]?.[0]).toBe(
      `http://requests:8421/api/requests/${REQUEST.id}/hand-off/pick`,
    );
  });

  it("works a handed-off request through its app: downloads, stopping, blocklist, following", async () => {
    const download = {
      id: "5",
      releaseTitle: "Dune.2021.1080p",
      itemIds: [],
      clientName: "qBittorrent",
      progress: 0.5,
      sizeBytes: null,
      secondsLeft: null,
      problem: null,
    };
    const listing = aClient(200, [download]);
    const blocked = aClient(200, [
      {
        id: "3",
        requestId: REQUEST.id,
        title: "Dune.2021.720p",
        indexerId: null,
        reason: verbatimMessage("Download failed"),
        at: "2026-10-01T10:00:00.000Z",
      },
    ]);
    const changing = aClient(200, REQUEST);
    const emptying = aClient(204, null);
    const base = `http://requests:8421/api/requests/${REQUEST.id}/hand-off`;

    expect(await listing.client.handOffDownloads(REQUEST.id)).toEqual({
      kind: "answered",
      value: [download],
    });
    expect((await blocked.client.handOffBlocklist(REQUEST.id)).kind).toBe("answered");
    expect(
      (
        await changing.client.handOffStop(REQUEST.id, "5", {
          next: "another",
          isDeletingFiles: true,
        })
      ).kind,
    ).toBe("answered");
    expect(
      (await changing.client.handOffFollow(REQUEST.id, { itemIds: [], isFollowed: false })).kind,
    ).toBe("answered");
    expect((await emptying.client.handOffLift(REQUEST.id, "3")).kind).toBe("answered");
    expect((await emptying.client.handOffRelease(REQUEST.id)).kind).toBe("answered");
    expect(
      [listing, blocked, changing, emptying].flatMap((one) =>
        one.fetch.mock.calls.map(([url]) => url),
      ),
    ).toEqual([
      `${base}/downloads`,
      `${base}/blocklist`,
      `${base}/downloads/5/stop`,
      `${base}/follow`,
      `${base}/blocklist/3`,
      `${base}/release`,
    ]);
  });

  it("lists what is followed, and searches for everything missing", async () => {
    expect(
      await aClient(200, [
        {
          id: REQUEST.id,
          kind: "film",
          tmdbId: 438631,
          musicBrainzId: null,
          openLibraryId: null,
          libraryId: "films",
        },
      ]).client.followedRequests(),
    ).toMatchObject({ kind: "answered", value: [{ tmdbId: 438631 }] });
    expect(
      await aClient(200, {
        searched: 3,
        startedAt: "2026-09-19T00:00:00.000Z",
      }).client.searchMissing(),
    ).toMatchObject({ kind: "answered", value: { searched: 3 } });
  });

  it("tells the service what every account is called now, and reads how many requests changed", async () => {
    const { client, fetch } = aClient(200, { renamed: 2 });

    expect(
      await client.renameAskers(
        [{ id: "someone", name: "Sam" }],
        [{ profileId: "00000000-0000-4000-8000-000000000001", name: "Dad" }],
      ),
    ).toEqual({
      kind: "answered",
      value: 2,
    });
    expect(fetch).toHaveBeenCalledWith(
      "http://requests:8421/api/askers/names",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          askers: [{ id: "someone", name: "Sam" }],
          profiles: [{ profileId: "00000000-0000-4000-8000-000000000001", name: "Dad" }],
        }),
      }),
    );
    expect((await aClient(200, { renamed: "two" }).client.renameAskers([], [])).kind).toBe(
      "silent",
    );
  });

  it("asks which library files the service filed, and by what", async () => {
    const { client, fetch } = aClient(200, {
      filed: { "/films/Heat.mkv": { source: "download", via: "qBittorrent" } },
    });

    expect(await client.filedOrigins(["/films/Heat.mkv"])).toEqual({
      kind: "answered",
      value: { "/films/Heat.mkv": { source: "download", via: "qBittorrent", release: null } },
    });
    expect(fetch).toHaveBeenCalledWith(
      "http://requests:8421/api/origins",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ paths: ["/films/Heat.mkv"] }),
      }),
    );
  });

  it("keeps a block id inside its own path segment when lifting a block", async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    const client = createRequestsClient({
      address: "http://requests:8421",
      secret: A_SECRET,
      fetch,
    });

    await client.liftBlock("abc", "../../indexers/1?x=%2F");

    expect(fetch).toHaveBeenCalledWith(
      "http://requests:8421/api/requests/abc/blocklist/..%2F..%2Findexers%2F1%3Fx%3D%252F",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
