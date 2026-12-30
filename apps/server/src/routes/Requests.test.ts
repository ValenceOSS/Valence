import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createApp } from "@ValenceServer/App";
import type { RealtimePublisher } from "@ValenceServer/realtime/RealtimePublisher";
import { GIVE_UP_DEFAULTS } from "@ValenceContracts/schemas/GiveUpRules";
import { MUSIC_SOURCES_DEFAULTS } from "@ValenceContracts/schemas/MusicSources";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { signUpForTest, makeAdministrator, TEST_ORIGIN } from "@ValenceServer/auth/signUpForTest";
import { createMemoryPermissionService } from "@ValenceServer/auth/createMemoryPermissionService";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createRequestsMonitor } from "@ValenceServer/requests/createRequestsMonitor";
import { createRequestsClient } from "@ValenceServer/requests/createRequestsClient";
import { jobDefinitionsFor } from "@ValenceServer/jobs/jobDefinitions";
import {
  RequestsAvailabilitySchema,
  NO_WORK,
  RequestsOverviewSchema,
  SOLVER_NOT_USED,
} from "@ValenceContracts/schemas/Requests";
import { ProfilesOnOfferSchema } from "@ValenceContracts/schemas/QualityProfile";
import type { RequestsStatus } from "@ValenceContracts/schemas/Requests";
import type { Permission } from "@ValenceContracts/schemas/Permission";
import type { QualityProfile } from "@ValenceContracts/schemas/QualityProfile";
import type { Library } from "@ValenceContracts/schemas/Library";
import { MediaRequestSchema } from "@ValenceContracts/schemas/MediaRequest";
import type {
  MusicCatalogueHit,
  MusicCatalogueKind,
  RequestCatalogue,
  VideoRequestKind,
} from "@ValenceContracts/schemas/MediaRequest";
import type { MissingAlbumMatcher } from "@ValenceServer/requests/missingAlbums/MissingAlbumMatcher";
import type { EventBus, WebhookOccurrence } from "@ValenceServer/events/EventBus";
import type { Discovery } from "@ValenceServer/requests/catalogue/Discovery";
import { NO_DISCOVERY } from "@ValenceServer/requests/catalogue/NO_DISCOVERY";
import type { LibraryService } from "@ValenceServer/library/LibraryService";
import type { SeriesFile } from "@ValenceServer/requests/catalogue/SeriesFile";
import { CatalogueListingSchema } from "@ValenceContracts/schemas/AdminCatalogue";

const A_STATUS: RequestsStatus = {
  version: "0.4.0",
  vpn: {
    isConfigured: true,
    isUp: true,
    publicAddress: "203.0.113.7",
    country: "Netherlands",
    checkedAt: "2026-09-19T12:00:00.000Z",
    problem: null,
    problemCode: null,
  },
  indexers: { total: 0, enabled: 0, failing: [] },
  solver: SOLVER_NOT_USED,
  fetchesSongs: false,
};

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
  createdAt: "2026-09-19T00:00:00.000Z",
  updatedAt: "2026-09-19T00:00:00.000Z",
};

const A_TEST = { isWorking: true, problem: null, capabilities: null, captcha: null };

/**
 * The requests service as it answers when everything goes well.
 */
const aWillingService = (url: string, init: { method?: string }): Response => {
  const answer = (status: number, body: object | null) =>
    new Response(body === null ? null : JSON.stringify(body), { status });
  const method = init.method ?? "GET";

  if (url.endsWith("/api/search")) {
    return answer(200, { releases: [], indexers: [] });
  }

  if (url.endsWith("/api/definitions") || url.endsWith("/api/definitions/refresh")) {
    return answer(200, {
      definitions: [],
      updatedAt: null,
      source: "Prowlarr/Indexers@master/definitions/v11",
      problem: null,
      problemCode: null,
    });
  }

  if (url.includes("/api/definitions/")) {
    return answer(200, {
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
      isBehindCloudflare: false,
    });
  }

  if (url.endsWith("/download")) {
    return new Response(new Uint8Array([0x64, 0x65]), {
      headers: { "content-type": "application/x-bittorrent" },
    });
  }

  if (url.endsWith("/test") || url.endsWith("/try")) {
    return answer(200, A_TEST);
  }

  if (method === "DELETE") {
    return answer(204, null);
  }

  if (method === "POST") {
    return answer(201, AN_INDEXER);
  }

  return answer(200, url.endsWith("/api/indexers") ? [AN_INDEXER] : AN_INDEXER);
};

const FILMS: Library = {
  id: "9b2d4f6e-1a3c-4e5f-8a7b-0c1d2e3f4a5b",
  name: "Films",
  kind: "movies",
  path: "/media/Films",
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
};

const MUSIC: Library = {
  id: "1c6a7e2b-3d4f-4a5b-9c8d-7e6f5a4b3c2d",
  name: "Music",
  kind: "music",
  path: "/media/Music",
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
};

const BOOKS: Library = {
  id: "5d7e9f1a-2b3c-4d5e-8f6a-7b8c9d0e1f2a",
  name: "Books",
  kind: "books",
  path: "/media/Books",
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
};

const SHOWS: Library = {
  ...FILMS,
  id: "2e4f6a8c-0b1d-4e3f-9a5b-7c9d1e3f5a7b",
  name: "Shows",
  kind: "shows",
  path: "/media/Shows",
};

const SHOW_FILES: readonly SeriesFile[] = [
  {
    libraryId: SHOWS.id,
    seriesId: "show",
    seriesKey: "folder:/media/Shows/Show",
    path: "/media/Shows/Show/Season 1/Show S01E01.mkv",
    season: 1,
    episode: 1,
    lastEpisode: null,
  },
];

const HOLDING_A_SHOW: Discovery = {
  ...NO_DISCOVERY,
  lookup: {
    ...NO_DISCOVERY.lookup,
    seriesFiles: (tmdbId) => Promise.resolve(tmdbId === "42" ? SHOW_FILES : []),
  },
};

/**
 * A library service that also says when a library is to be read again.
 *
 * @param service - The service.
 * @param onScan - Told the library asked about.
 * @returns The service.
 */
const scanningAs = (
  service: LibraryService,
  onScan?: (libraryId: string) => void,
): LibraryService => ({
  ...service,
  scan: (libraryId, force) => {
    onScan?.(libraryId);

    return service.scan(libraryId, force);
  },
});

const build = async ({
  isOn,
  granted = [],
  isAdministrator = false,
  service = aWillingService,
  events,
  describeForRequest,
  describeMusicForRequest,
  describeBookForRequest,
  searchMusicCatalogue,
  missingAlbums,
  discovery,
  libraries = [FILMS],
  onScan,
  realtime,
  requestsHeard,
}: {
  isOn: boolean;
  granted?: readonly Permission[];
  isAdministrator?: boolean;
  service?: (url: string, init: { method?: string; body?: string }) => Response;
  events?: EventBus;
  describeForRequest?: (tmdbId: number, kind: VideoRequestKind) => Promise<RequestCatalogue | null>;
  describeMusicForRequest?: (
    musicBrainzId: string,
    kind: MusicCatalogueKind,
  ) => Promise<RequestCatalogue | null>;
  describeBookForRequest?: (openLibraryId: number) => Promise<RequestCatalogue | null>;
  searchMusicCatalogue?: (query: string, kind: MusicCatalogueKind) => Promise<MusicCatalogueHit[]>;
  missingAlbums?: MissingAlbumMatcher;
  discovery?: Discovery;
  libraries?: Library[];
  onScan?: (libraryId: string) => void;
  realtime?: RealtimePublisher;
  requestsHeard?: { listen: (listener: () => void) => void };
}) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const readStatus = vi.fn(() => Promise.resolve({ kind: "answered" as const, status: A_STATUS }));
  const requests = isOn
    ? createRequestsMonitor({
        address: "http://requests:8421",
        client: { readStatus },
        onLost: vi.fn(),
        onRegained: vi.fn(),
        onVpnDown: vi.fn(),
        onVpnUp: vi.fn(),
      })
    : null;

  const app = createApp({
    auth,
    settings,
    permissions,
    requests,
    requestsClient: isOn
      ? createRequestsClient({
          address: "http://requests:8421",
          secret: "a-secret-long-enough-to-be-worth-keeping",
          fetch: (url, init) => Promise.resolve(service(url, init)),
        })
      : null,
    jobDefinitions: jobDefinitionsFor(isOn),
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: scanningAs(createMemoryLibraryService({ libraries, media: [] }), onScan),
    ...(events === undefined ? {} : { events }),
    ...(describeForRequest === undefined ? {} : { describeForRequest }),
    ...(describeMusicForRequest === undefined ? {} : { describeMusicForRequest }),
    ...(describeBookForRequest === undefined ? {} : { describeBookForRequest }),
    ...(searchMusicCatalogue === undefined ? {} : { searchMusicCatalogue }),
    ...(missingAlbums === undefined ? {} : { missingAlbums }),
    ...(discovery === undefined ? {} : { discovery }),
    ...(realtime === undefined ? {} : { realtime }),
    ...(requestsHeard === undefined ? {} : { requestsHeard }),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
  });

  const cookie = await signUpForTest(app, auth);
  const accountId = store.user[0]?.id ?? "";
  let roleId: string | null = null;

  if (isAdministrator) {
    await makeAdministrator(permissions, accountId);
  } else if (granted.length > 0) {
    const role = await permissions.createRole({
      name: "Purpose-made",
      position: 200,
      color: null,
      permissions: [...granted],
    });

    await permissions.assignRole(accountId, role.id);

    roleId = role.id;
  }

  const ask = (path: string, method = "GET", body?: object) =>
    app.request(`${TEST_ORIGIN}${path}`, {
      method,
      headers: {
        cookie,
        origin: TEST_ORIGIN,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  return { app, ask, readStatus, requests, accountId, roleId };
};

describe("GET /api/requests/availability", () => {
  it("says requesting is on to anybody signed in", async () => {
    const { ask } = await build({ isOn: true });
    const response = await ask("/api/requests/availability");

    expect(response.status).toBe(200);
    expect(RequestsAvailabilitySchema.parse(await response.json())).toEqual({
      isEnabled: true,
      kinds: ["film"],
      bookFormats: [],
      songs: false,
    });
  });

  it("offers books, as audiobooks, where the only book library is for audiobooks", async () => {
    const { ask } = await build({
      isOn: true,
      libraries: [{ ...BOOKS, kind: "audiobooks", name: "Audiobooks" }],
    });
    const response = await ask("/api/requests/availability");

    expect(RequestsAvailabilitySchema.parse(await response.json())).toEqual({
      isEnabled: true,
      kinds: ["book", "bookSeries"],
      bookFormats: ["audiobook"],
      songs: false,
    });
  });

  it("says requesting is off where the service was never set up", async () => {
    const { ask } = await build({ isOn: false });
    const response = await ask("/api/requests/availability");

    expect(RequestsAvailabilitySchema.parse(await response.json())).toEqual({
      isEnabled: false,
      kinds: [],
      bookFormats: [],
      songs: false,
    });
  });

  it("offers songs where a music library fetches its own and the service has a source for them", async () => {
    const songsOf = async (libraries: Library[], fetchesSongs: boolean) => {
      const { ask, readStatus, requests } = await build({ isOn: true, libraries });

      readStatus.mockResolvedValue({
        kind: "answered",
        status: { ...A_STATUS, fetchesSongs },
      });
      await requests?.check();

      return RequestsAvailabilitySchema.parse(
        await (await ask("/api/requests/availability")).json(),
      );
    };
    const handedOff = {
      ...MUSIC,
      fulfilment: {
        appId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        rootFolderPath: "/music",
        qualityProfileId: 1,
        metadataProfileId: null,
        searchesOnAdd: true,
      },
    };

    expect(await songsOf([MUSIC], true)).toMatchObject({
      kinds: ["artist", "album"],
      songs: true,
    });
    expect((await songsOf([MUSIC], false)).songs).toBe(false);
    expect((await songsOf([handedOff], true)).songs).toBe(false);
    expect((await songsOf([FILMS], true)).songs).toBe(false);
  });

  it("refuses somebody who is not signed in", async () => {
    const { app } = await build({ isOn: true });
    const response = await app.request(`${TEST_ORIGIN}/api/requests/availability`, {
      headers: { origin: TEST_ORIGIN },
    });

    expect(response.status).toBe(401);
  });
});

describe("GET /api/admin/requests", () => {
  it("says what the server last heard to whoever manages requesting", async () => {
    const { ask } = await build({ isOn: true, granted: ["requests.manage"] });
    const response = await ask("/api/admin/requests");

    expect(response.status).toBe(200);
    expect(RequestsOverviewSchema.parse(await response.json())).toEqual({
      address: "http://requests:8421",
      isReachable: false,
      problem: null,
      problemCode: null,
      checkedAt: null,
      status: null,
      work: NO_WORK,
    });
  });

  it("refuses somebody who may only approve requests", async () => {
    const { ask } = await build({ isOn: true, granted: ["requests.approve"] });

    expect((await ask("/api/admin/requests")).status).toBe(403);
  });

  it("says requesting is off rather than pretending there is a service", async () => {
    const { ask } = await build({ isOn: false, isAdministrator: true });

    expect((await ask("/api/admin/requests")).status).toBe(404);
  });
});

describe("POST /api/admin/requests/check", () => {
  it("asks the service now, and says what it said", async () => {
    const { ask, readStatus } = await build({ isOn: true, isAdministrator: true });
    const response = await ask("/api/admin/requests/check", "POST");

    expect(response.status).toBe(200);
    expect(readStatus).toHaveBeenCalledTimes(1);
    expect(RequestsOverviewSchema.parse(await response.json())).toMatchObject({
      isReachable: true,
      status: A_STATUS,
    });
  });

  it("refuses somebody who does not manage requesting", async () => {
    const { ask, readStatus } = await build({ isOn: true, granted: ["requests.ask"] });

    expect((await ask("/api/admin/requests/check", "POST")).status).toBe(403);
    expect(readStatus).not.toHaveBeenCalled();
  });

  it("says requesting is off", async () => {
    const { ask } = await build({ isOn: false, isAdministrator: true });

    expect((await ask("/api/admin/requests/check", "POST")).status).toBe(404);
  });
});

describe("GET /api/admin/jobs/definitions", () => {
  it("offers the requests check only while requesting is on", async () => {
    const on = await build({ isOn: true, isAdministrator: true });
    const off = await build({ isOn: false, isAdministrator: true });
    const kindsFrom = async (response: Response) =>
      JSON.stringify(await response.json()).includes("server.checkRequests");

    expect(await kindsFrom(await on.ask("/api/admin/jobs/definitions"))).toBe(true);
    expect(await kindsFrom(await off.ask("/api/admin/jobs/definitions"))).toBe(false);
  });
});

describe("GET /api/admin/permissions", () => {
  it("offers the requests permissions only while requesting is on", async () => {
    const on = await build({ isOn: true, isAdministrator: true });
    const off = await build({ isOn: false, isAdministrator: true });
    const offersRequests = async (response: Response) =>
      JSON.stringify(await response.json()).includes("requests.ask");

    expect(await offersRequests(await on.ask("/api/admin/permissions"))).toBe(true);
    expect(await offersRequests(await off.ask("/api/admin/permissions"))).toBe(false);
  });
});

describe("indexers and searching, through the server", () => {
  const ID = AN_INDEXER.id;
  const DRAFT = { name: "Jackett", kind: "torznab", url: "http://jackett:9117/", apiKey: "a-key" };

  it("lists, adds, changes, tests, tries and removes indexers for whoever manages requesting", async () => {
    const { ask } = await build({ isOn: true, granted: ["requests.manage"] });

    expect((await ask("/api/admin/requests/indexers")).status).toBe(200);
    expect((await ask("/api/admin/requests/indexers", "POST", DRAFT)).status).toBe(201);
    expect((await ask("/api/admin/requests/indexers/try", "POST", DRAFT)).status).toBe(200);
    expect((await ask(`/api/admin/requests/indexers/${ID}`, "PATCH", { priority: 3 })).status).toBe(
      200,
    );
    expect((await ask(`/api/admin/requests/indexers/${ID}/test`, "POST")).status).toBe(200);
    expect((await ask(`/api/admin/requests/indexers/${ID}/try`, "POST", DRAFT)).status).toBe(200);
    expect((await ask(`/api/admin/requests/indexers/${ID}`, "DELETE")).status).toBe(204);
    expect((await ask("/api/admin/requests/search", "POST", { query: "dune" })).status).toBe(200);
  });

  it("asks the service how it is again once an indexer is added, changed, tested or removed", async () => {
    const { ask, readStatus } = await build({ isOn: true, granted: ["requests.manage"] });

    await ask("/api/admin/requests/indexers", "POST", DRAFT);
    await ask(`/api/admin/requests/indexers/${ID}`, "PATCH", { priority: 3 });
    await ask(`/api/admin/requests/indexers/${ID}/test`, "POST");
    await ask(`/api/admin/requests/indexers/${ID}`, "DELETE");

    expect(readStatus).toHaveBeenCalledTimes(4);

    await ask("/api/admin/requests/indexers");
    await ask("/api/admin/requests/indexers/try", "POST", DRAFT);

    expect(readStatus).toHaveBeenCalledTimes(4);
  });

  it("never hands an indexer’s key back", async () => {
    const { ask } = await build({ isOn: true, isAdministrator: true });
    const listed = JSON.stringify(await (await ask("/api/admin/requests/indexers")).json());

    expect(listed).toContain('"hasApiKey":true');
    expect(listed).not.toContain("a-key");
  });

  it.each([
    ["GET", "/api/admin/requests/indexers", undefined],
    ["POST", "/api/admin/requests/indexers", DRAFT],
    ["POST", "/api/admin/requests/indexers/try", DRAFT],
    ["PATCH", `/api/admin/requests/indexers/${ID}`, { priority: 3 }],
    ["DELETE", `/api/admin/requests/indexers/${ID}`, undefined],
    ["POST", `/api/admin/requests/indexers/${ID}/test`, undefined],
    ["POST", `/api/admin/requests/indexers/${ID}/try`, DRAFT],
    ["POST", "/api/admin/requests/search", { query: "dune" }],
  ])(
    "refuses %s %s to somebody who does not manage requesting, and while it is off",
    async (method, path, body) => {
      const refused = await build({ isOn: true, granted: ["requests.approve"] });
      const off = await build({ isOn: false, isAdministrator: true });

      expect((await refused.ask(path, method, body)).status).toBe(403);
      expect((await off.ask(path, method, body)).status).toBe(404);
    },
  );

  it.each([
    ["GET", "/api/admin/requests/indexers", undefined],
    ["POST", "/api/admin/requests/indexers", DRAFT],
    ["POST", "/api/admin/requests/indexers/try", DRAFT],
    ["PATCH", `/api/admin/requests/indexers/${ID}`, { priority: 3 }],
    ["DELETE", `/api/admin/requests/indexers/${ID}`, undefined],
    ["POST", `/api/admin/requests/indexers/${ID}/test`, undefined],
    ["POST", `/api/admin/requests/indexers/${ID}/try`, DRAFT],
    ["POST", "/api/admin/requests/search", { query: "dune" }],
  ])("says %s %s could not reach a service that is down", async (method, path, body) => {
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      service: () => new Response(null, { status: 503 }),
    });

    expect((await ask(path, method, body)).status).toBe(502);
  });

  it("passes on the service turning away an indexer it does not have", async () => {
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      service: () => new Response(JSON.stringify({ error: "No such indexer." }), { status: 404 }),
    });

    for (const [method, path, body] of [
      ["PATCH", `/api/admin/requests/indexers/${ID}`, { priority: 3 }],
      ["DELETE", `/api/admin/requests/indexers/${ID}`, undefined],
      ["POST", `/api/admin/requests/indexers/${ID}/test`, undefined],
    ] as const) {
      const response = await ask(path, method, body);

      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({ error: "No such indexer." });
    }

    expect((await ask("/api/admin/requests/indexers")).status).toBe(502);
  });

  it("passes on the service refusing what it was sent", async () => {
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      service: () =>
        new Response(JSON.stringify({ error: "That isn’t a valid indexer." }), { status: 400 }),
    });

    for (const [method, path, body] of [
      ["POST", "/api/admin/requests/indexers", DRAFT],
      ["POST", "/api/admin/requests/indexers/try", DRAFT],
      ["PATCH", `/api/admin/requests/indexers/${ID}`, { priority: 3 }],
      ["POST", `/api/admin/requests/indexers/${ID}/try`, DRAFT],
      ["POST", "/api/admin/requests/search", { query: "dune" }],
    ] as const) {
      expect((await ask(path, method, body)).status).toBe(400);
    }
  });

  it("refuses a body that is not what the route takes, before asking the service", async () => {
    const { ask } = await build({ isOn: true, isAdministrator: true });

    expect((await ask("/api/admin/requests/indexers", "POST", { name: "x" })).status).toBe(400);
  });
});

describe("the catalogue and fetching releases, through the server", () => {
  const ID = AN_INDEXER.id;

  it("lists, refreshes and describes definitions for whoever manages requesting", async () => {
    const { ask } = await build({ isOn: true, granted: ["requests.manage"] });

    expect((await ask("/api/admin/requests/definitions")).status).toBe(200);
    expect((await ask("/api/admin/requests/definitions/refresh", "POST")).status).toBe(200);
    expect((await ask("/api/admin/requests/definitions/GeneralTracker")).status).toBe(200);
  });

  it("fetches a release as a file to save", async () => {
    const { ask } = await build({ isOn: true, isAdministrator: true });
    const response = await ask(`/api/admin/requests/indexers/${ID}/download`, "POST", {
      url: "https://x/1",
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="release.torrent"',
    );
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([0x64, 0x65]));
  });

  it("names an NZB as one, and gives a magnet link as JSON", async () => {
    const nzb = await build({
      isOn: true,
      isAdministrator: true,
      service: () => new Response("<nzb/>", { headers: { "content-type": "application/x-nzb" } }),
    });

    expect(
      (
        await nzb.ask(`/api/admin/requests/indexers/${ID}/download`, "POST", { url: "x" })
      ).headers.get("content-disposition"),
    ).toBe('attachment; filename="release.nzb"');

    const magnet = await build({
      isOn: true,
      isAdministrator: true,
      service: () =>
        new Response(JSON.stringify({ magnet: "magnet:?xt=urn:btih:A" }), {
          headers: { "content-type": "application/json" },
        }),
    });

    expect(
      await (
        await magnet.ask(`/api/admin/requests/indexers/${ID}/download`, "POST", { url: "x" })
      ).json(),
    ).toEqual({
      magnet: "magnet:?xt=urn:btih:A",
    });
  });

  it("refuses to fetch without saying what, and passes on a refusal or a silence", async () => {
    const { ask } = await build({ isOn: true, isAdministrator: true });

    expect((await ask(`/api/admin/requests/indexers/${ID}/download`, "POST", {})).status).toBe(400);

    const missing = await build({
      isOn: true,
      isAdministrator: true,
      service: () => new Response(JSON.stringify({ error: "No such indexer." }), { status: 404 }),
    });

    expect(
      (await missing.ask(`/api/admin/requests/indexers/${ID}/download`, "POST", { url: "x" }))
        .status,
    ).toBe(404);

    const down = await build({
      isOn: true,
      isAdministrator: true,
      service: () => new Response(null, { status: 503 }),
    });

    expect(
      (await down.ask(`/api/admin/requests/indexers/${ID}/download`, "POST", { url: "x" })).status,
    ).toBe(502);
    expect((await down.ask("/api/admin/requests/definitions")).status).toBe(502);
    expect((await down.ask("/api/admin/requests/definitions/refresh", "POST")).status).toBe(502);
    expect((await down.ask("/api/admin/requests/definitions/x")).status).toBe(502);
    expect((await missing.ask("/api/admin/requests/definitions/x")).status).toBe(404);
  });

  it.each([
    ["GET", "/api/admin/requests/definitions"],
    ["POST", "/api/admin/requests/definitions/refresh"],
    ["GET", "/api/admin/requests/definitions/x"],
    ["POST", `/api/admin/requests/indexers/${AN_INDEXER.id}/download`],
  ])(
    "refuses %s %s to somebody who does not manage requesting, and while it is off",
    async (method, path) => {
      const refused = await build({ isOn: true, granted: ["requests.approve"] });
      const off = await build({ isOn: false, isAdministrator: true });

      const body = method === "POST" ? { url: "x" } : undefined;

      expect((await refused.ask(path, method, body)).status).toBe(403);
      expect((await off.ask(path, method, body)).status).toBe(404);
    },
  );
});

describe("connected apps, through the server", () => {
  const APP = {
    id: "3f0e8a52-7b1c-4d2e-9f3a-5b6c7d8e9f01",
    name: "Radarr",
    kind: "radarr",
    url: "http://radarr:7878",
    hasApiKey: true,
    remotePath: "",
    localPath: "",
    isEnabled: true,
    isWorking: null,
    version: null,
    lastCheckedAt: null,
    lastProblem: null,
    lastProblemCode: null,
    createdAt: "2026-09-30T00:00:00.000Z",
    updatedAt: "2026-09-30T00:00:00.000Z",
  };

  const DRAFT = { name: "Radarr", kind: "radarr", url: "http://radarr:7878", apiKey: "k" };

  /**
   * The requests service as it answers questions about connected apps when everything goes well.
   */
  const aWillingKeeper = (url: string, init: { method?: string }): Response => {
    const method = init.method ?? "GET";

    if (method === "DELETE") {
      return new Response(null, { status: 204 });
    }

    if (url.endsWith("/test") || url.endsWith("/try")) {
      return Response.json({ isWorking: true, problem: null, problemCode: null, version: "5.14" });
    }

    if (url.endsWith("/choices")) {
      return Response.json({ rootFolders: [], qualityProfiles: [], metadataProfiles: [] });
    }

    if (url.endsWith("/queue")) {
      return Response.json({ apps: [], items: [] });
    }

    if (url.endsWith("/import-indexers")) {
      return Response.json({ added: 1, updated: 0, removed: 0, unchanged: 0 });
    }

    if (url.endsWith("/api/arr-apps")) {
      return method === "POST" ? Response.json(APP, { status: 201 }) : Response.json([APP]);
    }

    return Response.json(APP);
  };

  const ROUTES = [
    ["GET", "/api/admin/requests/arr-apps", undefined, 200],
    ["POST", "/api/admin/requests/arr-apps", DRAFT, 201],
    ["POST", "/api/admin/requests/arr-apps/try", DRAFT, 200],
    ["GET", "/api/admin/requests/arr-apps/queue", undefined, 200],
    ["PATCH", `/api/admin/requests/arr-apps/${APP.id}`, { name: "Films" }, 200],
    ["POST", `/api/admin/requests/arr-apps/${APP.id}/test`, undefined, 200],
    ["POST", `/api/admin/requests/arr-apps/${APP.id}/try`, DRAFT, 200],
    ["GET", `/api/admin/requests/arr-apps/${APP.id}/choices`, undefined, 200],
    ["POST", `/api/admin/requests/arr-apps/${APP.id}/import-indexers`, undefined, 200],
    ["DELETE", `/api/admin/requests/arr-apps/${APP.id}`, undefined, 204],
  ] as const;

  it.each(ROUTES)(
    "answers %s %s for whoever manages requesting",
    async (method, path, body, status) => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.manage"],
        service: aWillingKeeper,
      });

      expect((await ask(path, method, body)).status).toBe(status);
    },
  );

  it("lets whoever edits libraries read the apps and their choices, and nothing more", async () => {
    const { ask } = await build({ isOn: true, granted: ["library.edit"], service: aWillingKeeper });

    expect((await ask("/api/admin/requests/arr-apps")).status).toBe(200);
    expect((await ask(`/api/admin/requests/arr-apps/${APP.id}/choices`)).status).toBe(200);
    expect((await ask("/api/admin/requests/arr-apps", "POST", DRAFT)).status).toBe(403);
  });

  it("hands a library’s requests only to an app of the kind it holds", async () => {
    const fulfilment = {
      appId: APP.id,
      rootFolderPath: "/movies",
      qualityProfileId: 4,
      metadataProfileId: null,
      searchesOnAdd: true,
    };
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      service: aWillingKeeper,
      libraries: [FILMS, MUSIC],
    });
    const change = (id: string, given: object | null) =>
      ask(`/api/libraries/${id}`, "PATCH", { defaultAudioLanguage: null, fulfilment: given });

    expect(await (await change(FILMS.id, fulfilment)).json()).toMatchObject({ fulfilment });
    expect((await change(MUSIC.id, fulfilment)).status).toBe(400);
    expect((await change(FILMS.id, { ...fulfilment, appId: MUSIC.id })).status).toBe(400);
    expect(await (await change(FILMS.id, null)).json()).toMatchObject({ fulfilment: null });
  });
});

describe("download clients and the queue, through the server", () => {
  const CLIENT = {
    id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    name: "qBittorrent",
    kind: "qbittorrent",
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
    createdAt: "2026-09-19T00:00:00.000Z",
    updatedAt: "2026-09-19T00:00:00.000Z",
  };

  const DOWNLOAD = {
    id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    clientId: CLIENT.id,
    clientName: "qBittorrent",
    protocol: "torrent",
    libraryKind: "movies",
    title: "Dune",
    indexerName: "Jackett",
    state: "downloading",
    problem: null,
    problemCode: null,
    progress: 0.5,
    sizeBytes: 1000,
    doneBytes: 500,
    downloadBytesPerSecond: 100,
    uploadBytesPerSecond: 5,
    secondsLeft: 5,
    seeds: 9,
    peers: 2,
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

  const DRAFT = { name: "qBittorrent", kind: "qbittorrent", url: "http://qbittorrent:8080" };

  const SEND = {
    indexerId: AN_INDEXER.id,
    url: "magnet:?xt=urn:btih:x",
    title: "Dune",
    protocol: "torrent",
    libraryKind: "movies",
  };

  const asked: string[] = [];

  /**
   * The requests service as it answers download questions when everything goes well.
   */
  const aWillingQueue = (url: string, init: { method?: string }): Response => {
    const answer = (status: number, body: object | null) =>
      new Response(body === null ? null : JSON.stringify(body), { status });
    const method = init.method ?? "GET";

    asked.push(`${method} ${url}`);

    if (method === "DELETE") {
      return answer(204, null);
    }

    if (url.endsWith("/test") || url.endsWith("/try")) {
      return answer(200, { isWorking: true, problem: null, version: "v5.0.1" });
    }

    if (url.endsWith("/pause") || url.endsWith("/resume")) {
      return answer(200, DOWNLOAD);
    }

    if (url.endsWith("/api/downloads")) {
      return method === "POST"
        ? answer(201, DOWNLOAD)
        : answer(200, { clients: [], downloads: [DOWNLOAD], checkedAt: null });
    }

    if (url.endsWith("/api/clients")) {
      return method === "POST" ? answer(201, CLIENT) : answer(200, [CLIENT]);
    }

    if (url.endsWith("/api/give-up-rules")) {
      return answer(200, GIVE_UP_DEFAULTS);
    }

    if (url.endsWith("/api/music-sources")) {
      return answer(200, { ...MUSIC_SOURCES_DEFAULTS, available: ["torrent"] });
    }

    return answer(200, CLIENT);
  };

  const ROUTES = [
    ["GET", "/api/admin/requests/clients", undefined, 200],
    ["POST", "/api/admin/requests/clients", DRAFT, 201],
    ["POST", "/api/admin/requests/clients/try", DRAFT, 200],
    ["PATCH", `/api/admin/requests/clients/${CLIENT.id}`, { priority: 3 }, 200],
    ["POST", `/api/admin/requests/clients/${CLIENT.id}/test`, undefined, 200],
    ["POST", `/api/admin/requests/clients/${CLIENT.id}/try`, DRAFT, 200],
    ["DELETE", `/api/admin/requests/clients/${CLIENT.id}`, undefined, 204],
    ["GET", "/api/admin/requests/give-up-rules", undefined, 200],
    ["PUT", "/api/admin/requests/give-up-rules", GIVE_UP_DEFAULTS, 200],
    ["GET", "/api/admin/requests/music-sources", undefined, 200],
    ["PUT", "/api/admin/requests/music-sources", MUSIC_SOURCES_DEFAULTS, 200],
    ["GET", "/api/admin/requests/downloads", undefined, 200],
    ["POST", "/api/admin/requests/downloads", SEND, 201],
    ["POST", `/api/admin/requests/downloads/${DOWNLOAD.id}/pause`, undefined, 200],
    ["POST", `/api/admin/requests/downloads/${DOWNLOAD.id}/resume`, undefined, 200],
    ["DELETE", `/api/admin/requests/downloads/${DOWNLOAD.id}?deleteData=true`, undefined, 204],
  ] as const;

  it.each(ROUTES)(
    "answers %s %s for whoever manages requesting",
    async (method, path, body, status) => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.manage"],
        service: aWillingQueue,
      });

      expect((await ask(path, method, body)).status).toBe(status);
    },
  );

  it("asks the service to delete what was downloaded only where asked", async () => {
    const { ask } = await build({ isOn: true, isAdministrator: true, service: aWillingQueue });

    asked.length = 0;
    await ask(`/api/admin/requests/downloads/${DOWNLOAD.id}?deleteData=true`, "DELETE");
    await ask(`/api/admin/requests/downloads/${DOWNLOAD.id}`, "DELETE");

    expect(asked).toStrictEqual([
      `DELETE http://requests:8421/api/downloads/${DOWNLOAD.id}?deleteData=true`,
      `DELETE http://requests:8421/api/downloads/${DOWNLOAD.id}?deleteData=false`,
    ]);
  });

  it("never hands a client’s password back", async () => {
    const { ask } = await build({ isOn: true, isAdministrator: true, service: aWillingQueue });
    const listed = JSON.stringify(await (await ask("/api/admin/requests/clients")).json());

    expect(listed).toContain('"hasPassword":true');
    expect(listed).not.toContain('password":"');
  });

  it.each(ROUTES)(
    "refuses %s %s to somebody who does not manage requesting, and while it is off",
    async (method, path, body) => {
      const refused = await build({
        isOn: true,
        granted: ["requests.approve"],
        service: aWillingQueue,
      });
      const off = await build({ isOn: false, isAdministrator: true });

      expect((await refused.ask(path, method, body)).status).toBe(403);
      expect((await off.ask(path, method, body)).status).toBe(404);
    },
  );

  it.each(ROUTES)(
    "says %s %s could not reach a service that is down",
    async (method, path, body) => {
      const { ask } = await build({
        isOn: true,
        isAdministrator: true,
        service: () => new Response(null, { status: 503 }),
      });

      expect((await ask(path, method, body)).status).toBe(502);
    },
  );

  it("passes on why a release was not sent, and a download the service does not have", async () => {
    const refusing = await build({
      isOn: true,
      isAdministrator: true,
      service: () =>
        new Response(JSON.stringify({ error: "No torrent client is set up and turned on" }), {
          status: 400,
        }),
    });
    const sent = await refusing.ask("/api/admin/requests/downloads", "POST", SEND);

    expect(sent.status).toBe(400);
    expect(await sent.json()).toMatchObject({
      error: "No torrent client is set up and turned on",
    });

    const missing = await build({
      isOn: true,
      isAdministrator: true,
      service: () => new Response(JSON.stringify({ error: "No such download." }), { status: 404 }),
    });

    expect(
      (await missing.ask(`/api/admin/requests/downloads/${DOWNLOAD.id}/pause`, "POST")).status,
    ).toBe(404);
  });

  it("files a download into any library there is, and not into one there is not", async () => {
    const libraries: Array<{ id: string; path: string }> = [];
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      libraries: [FILMS, MUSIC, BOOKS],
      service: (url, init) => {
        if (url.endsWith("/file")) {
          libraries.push(
            z
              .object({ library: z.object({ id: z.string(), path: z.string() }) })
              .parse(JSON.parse(init.body ?? "{}")).library,
          );

          return new Response(JSON.stringify(DOWNLOAD), { status: 200 });
        }

        return aWillingQueue(url, init);
      },
    });

    const filed = await ask(`/api/admin/requests/downloads/${DOWNLOAD.id}/file`, "POST", {
      libraryId: FILMS.id,
    });

    expect(filed.status).toBe(200);

    await ask(`/api/admin/requests/downloads/${DOWNLOAD.id}/file`, "POST", {
      libraryId: MUSIC.id,
    });
    await ask(`/api/admin/requests/downloads/${DOWNLOAD.id}/file`, "POST", {
      libraryId: BOOKS.id,
    });

    expect(libraries).toEqual([
      { id: FILMS.id, path: "/media/Films" },
      { id: MUSIC.id, path: "/media/Music" },
      { id: BOOKS.id, path: "/media/Books" },
    ]);
    expect(
      await (
        await ask(`/api/admin/requests/downloads/${DOWNLOAD.id}/file`, "POST", {
          libraryId: "elsewhere",
        })
      ).json(),
    ).toMatchObject({ error: "No such library." });
  });

  it("imports a download a request fetched now, naming no library", async () => {
    const asked: Array<string | undefined> = [];
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      libraries: [FILMS],
      service: (url, init) => {
        if (url.endsWith("/file")) {
          asked.push(init.body);

          return new Response(JSON.stringify(DOWNLOAD), { status: 200 });
        }

        return aWillingQueue(url, init);
      },
    });

    const filed = await ask(`/api/admin/requests/downloads/${DOWNLOAD.id}/file`, "POST", {});

    expect(filed.status).toBe(200);
    expect(asked).toEqual([JSON.stringify({ library: null })]);
  });

  it("sends a release for the library of its kind it will be filed into, and for none where there is none", async () => {
    const libraries: Array<{ id: string; path: string } | null> = [];
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      libraries: [FILMS, MUSIC, BOOKS],
      service: (url, init) => {
        libraries.push(
          z
            .object({ library: z.object({ id: z.string(), path: z.string() }).nullable() })
            .parse(JSON.parse(init.body ?? "{}")).library,
        );

        return aWillingQueue(url, init);
      },
    });

    await ask("/api/admin/requests/downloads", "POST", SEND);
    await ask("/api/admin/requests/downloads", "POST", { ...SEND, libraryId: "elsewhere" });
    await ask("/api/admin/requests/downloads", "POST", { ...SEND, libraryKind: "shows" });
    await ask("/api/admin/requests/downloads", "POST", {
      ...SEND,
      libraryKind: "music",
      library: { id: "x", path: "/etc" },
    });
    await ask("/api/admin/requests/downloads", "POST", { ...SEND, libraryKind: "books" });

    expect(libraries).toEqual([
      { id: FILMS.id, path: "/media/Films" },
      null,
      null,
      { id: MUSIC.id, path: "/media/Music" },
      { id: BOOKS.id, path: "/media/Books" },
    ]);
  });

  it("refuses a release that is not one before asking the service", async () => {
    const { ask } = await build({ isOn: true, isAdministrator: true, service: aWillingQueue });

    asked.length = 0;

    expect((await ask("/api/admin/requests/downloads", "POST", { title: "Dune" })).status).toBe(
      400,
    );
    expect(asked).toStrictEqual([]);
  });
});

describe("quality profiles, through the server", () => {
  const PROFILE = {
    id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    name: "HD",
    kind: "video",
    qualities: ["bluray-1080p"],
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
   * The requests service as it answers profile questions when everything goes well.
   */
  const aWillingKeeper = (url: string, init: { method?: string }): Response => {
    const method = init.method ?? "GET";

    if (method === "DELETE") {
      return new Response(null, { status: 204 });
    }

    if (url.endsWith("/api/profiles/order")) {
      return new Response(JSON.stringify([PROFILE]), { status: 200 });
    }

    if (url.endsWith("/api/profiles")) {
      return method === "POST"
        ? new Response(JSON.stringify(PROFILE), { status: 201 })
        : new Response(JSON.stringify([PROFILE]), { status: 200 });
    }

    return new Response(JSON.stringify(PROFILE), { status: 200 });
  };

  const ROUTES = [
    ["GET", "/api/admin/requests/profiles", undefined, 200],
    ["POST", "/api/admin/requests/profiles", { name: "HD", kind: "video" }, 201],
    ["PATCH", `/api/admin/requests/profiles/${PROFILE.id}`, { name: "UHD" }, 200],
    ["PUT", "/api/admin/requests/profiles/order", { ids: [PROFILE.id] }, 200],
    ["DELETE", `/api/admin/requests/profiles/${PROFILE.id}`, undefined, 204],
  ] as const;

  it.each(ROUTES)(
    "answers %s %s for whoever manages requesting",
    async (method, path, body, status) => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.manage"],
        service: aWillingKeeper,
      });

      expect((await ask(path, method, body)).status).toBe(status);
    },
  );

  it.each(ROUTES)(
    "refuses %s %s to somebody who does not manage requesting, and while it is off",
    async (method, path, body) => {
      const refused = await build({
        isOn: true,
        granted: ["requests.approve"],
        service: aWillingKeeper,
      });
      const off = await build({ isOn: false, isAdministrator: true });

      expect((await refused.ask(path, method, body)).status).toBe(403);
      expect((await off.ask(path, method, body)).status).toBe(404);
    },
  );

  it("passes on a profile the service does not have, and one it will not take", async () => {
    const missing = await build({
      isOn: true,
      isAdministrator: true,
      service: () => new Response(JSON.stringify({ error: "No such profile." }), { status: 404 }),
    });

    expect((await missing.ask(`/api/admin/requests/profiles/${PROFILE.id}`, "DELETE")).status).toBe(
      404,
    );
    expect((await missing.ask("/api/admin/requests/profiles", "POST", { name: "x" })).status).toBe(
      400,
    );
  });
});

describe("requests for films and series, through the server", () => {
  const REQUEST = {
    id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    kind: "film",
    tmdbId: 438631,
    musicBrainzId: null,
    openLibraryId: null,
    title: "Dune",
    artistName: null,
    year: 2021,
    overview: null,
    posterUrl: null,
    libraryId: FILMS.id,
    profileId: null,
    profileName: null,
    isPickedByHand: false,
    state: "wanted",
    problem: null,
    problemCode: null,
    approval: "approved",
    refusedBecause: verbatimMessage("No room"),
    requestedBy: { id: "someone-else", name: "Someone" },
    seasons: null,
    releaseTypes: null,
    releaseDate: "2021-12-03",
    items: [],
    mediaId: null,
    createdAt: "2026-09-19T00:00:00.000Z",
    updatedAt: "2026-09-19T00:00:00.000Z",
  };

  const DUNE: RequestCatalogue = {
    title: "Dune",
    year: 2021,
    aliases: [],
    overview: null,
    posterUrl: null,
    runtimeMinutes: 155,
    releaseDates: { theatrical: null, digital: "2021-12-03", physical: null },
    episodes: [],
    isEnded: false,
    artist: null,
    albums: [],
  };

  const SECOND_ID = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";

  const sent: Array<{ method: string; url: string; body: string | undefined }> = [];

  const PROFILES: QualityProfile[] = [];

  /**
   * What was sent to a path, as it was written. Found by path rather than by position, because
   * every ask reads the profiles first and counting calls would be counting something else.
   *
   * @param ending - What the path ends with.
   * @returns The body, or an empty object where nothing was sent there.
   */
  const bodySentTo = (ending: string): string =>
    sent.find(({ url }) => url.endsWith(ending))?.body ?? "{}";

  /**
   * A profile for HD video that nobody is named on, with whatever a test cares about changed.
   *
   * @param id - Its id.
   * @param name - What it is called.
   * @param extra - What to change.
   * @returns The profile.
   */
  const aProfile = (
    id: string,
    name: string,
    extra: Partial<QualityProfile> = {},
  ): QualityProfile => ({
    id,
    name,
    kind: "video",
    qualities: [],
    musicQualities: [],
    smallestMb: null,
    largestMb: null,
    sizes: [],
    preferredWords: [],
    requiredWords: [],
    bannedWords: [],
    formats: [],
    minFormatScore: 0,
    upgradeUntilFormatScore: null,
    isUpgrading: false,
    releaseWait: "digital",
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
    ...extra,
  });

  /**
   * The requests service as it answers questions about requests when everything goes well.
   */
  const aWillingKeeper = (url: string, init: { method?: string; body?: string }): Response => {
    const method = init.method ?? "GET";

    sent.push({ method, url, body: init.body });

    if (method === "DELETE") {
      return new Response(null, { status: 204 });
    }

    if (url.endsWith("/api/requests/missing")) {
      return Response.json({ searched: 1, startedAt: "2026-09-19T00:00:00.000Z" });
    }

    if (url.includes("/blocklist")) {
      return Response.json([
        {
          id: "9f2504e0-4f89-41d3-9a0c-0305e82c3309",
          requestId: REQUEST.id,
          title: "Dune.2021.2160p",
          indexerId: null,
          reason: verbatimMessage("It stalled"),
          at: "2026-09-19T00:00:00.000Z",
        },
      ]);
    }

    if (url.endsWith("/log")) {
      return Response.json([
        { id: 1, at: "2026-09-19T00:00:00.000Z", message: verbatimMessage("Searched.") },
      ]);
    }

    if (url.endsWith("/api/profiles")) {
      return Response.json(PROFILES);
    }

    if (url.endsWith("/releases")) {
      return Response.json({ releases: [], indexers: [], judgements: [], pickedId: null });
    }

    if (url.endsWith("/api/requests")) {
      return method === "POST"
        ? Response.json({ request: REQUEST, isNew: true }, { status: 201 })
        : Response.json([REQUEST, { ...REQUEST, requestedBy: { id: "x", name: "X" } }]);
    }

    return Response.json(REQUEST);
  };

  const RELEASE = {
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
  };

  it("asks for a film in the films library, as whoever is signed in, approved where they may", async () => {
    const published = vi.fn<(occurrence: WebhookOccurrence) => Promise<void>>(() =>
      Promise.resolve(),
    );
    const { ask, accountId } = await build({
      isOn: true,
      granted: ["requests.ask", "requests.autoApprove"],
      service: aWillingKeeper,
      events: { publish: published },
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;

    const made = await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 });

    expect(made.status).toBe(201);
    expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({
      libraryId: FILMS.id,
      libraryPath: "/media/Films",
      isApproved: true,
      requestedBy: { id: accountId },
      catalogue: { title: "Dune" },
    });
    const said = published.mock.calls.map(([occurrence]) => occurrence);

    expect(said.find((one) => one.event === "requests.made")).toMatchObject({
      data: {
        title: "Dune",
        kind: "film",
        requestedBy: "Someone",
        request: { title: "Dune", kind: "film", requestedBy: "Someone" },
      },
    });
    expect(said.find((one) => one.event === "requests.approved")).toMatchObject({
      data: { title: "Dune", approvedBy: null, request: { title: "Dune", kind: "film" } },
    });
  });

  it("follows a title nobody asked for, approved and without saying anybody asked", async () => {
    const published = vi.fn<(occurrence: WebhookOccurrence) => Promise<void>>(() =>
      Promise.resolve(),
    );
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask", "requests.manage"],
      service: (url: string, init: { method?: string; body?: string }) => {
        const answer = aWillingKeeper(url, init);

        return url.endsWith("/api/requests") && init.method === "POST"
          ? Response.json(
              { request: { ...REQUEST, origin: "monitored" }, isNew: true },
              { status: 201 },
            )
          : answer;
      },
      events: { publish: published },
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;

    const made = await ask("/api/requests/media", "POST", {
      kind: "film",
      tmdbId: 438631,
      origin: "monitored",
    });

    expect(made.status).toBe(201);
    expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({
      origin: "monitored",
      isApproved: true,
    });
    expect(published).not.toHaveBeenCalled();
  });

  it("lets only whoever manages requests follow a title nobody asked for", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask", "requests.autoApprove"],
      service: aWillingKeeper,
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;

    const refused = await ask("/api/requests/media", "POST", {
      kind: "film",
      tmdbId: 438631,
      origin: "monitored",
    });

    expect(refused.status).toBe(403);
    expect(sent.some(({ url }) => url.endsWith("/api/requests"))).toBe(false);
  });

  it("hands a film to the connected app its library names, and keeps a book Valence’s own", async () => {
    const fulfilment = {
      appId: "3f0e8a52-7b1c-4d2e-9f3a-5b6c7d8e9f01",
      rootFolderPath: "/movies",
      qualityProfileId: 4,
      metadataProfileId: null,
      searchesOnAdd: true,
    };
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      describeForRequest: () => Promise.resolve(DUNE),
      libraries: [{ ...FILMS, fulfilment }],
    });

    sent.length = 0;
    await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 });

    expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ handOff: fulfilment });
  });

  it("refuses to ask for what the catalogue does not know, or where there is no library for it", async () => {
    const unknown = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
    });

    expect(
      await (await unknown.ask("/api/requests/media", "POST", { kind: "film", tmdbId: 1 })).json(),
    ).toMatchObject({ error: "The catalogue doesn’t have that, or can’t be reached right now." });

    const nowhere = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      describeForRequest: () => Promise.resolve(DUNE),
    });

    expect(
      await (
        await nowhere.ask("/api/requests/media", "POST", { kind: "series", tmdbId: 1 })
      ).json(),
    ).toMatchObject({ error: "There’s no series library to put it in." });
    expect(
      (await nowhere.ask("/api/requests/media", "POST", { kind: "film", tmdbId: 1 })).status,
    ).toBe(201);
  });

  it("watches an artist, described by MusicBrainz, into the music library", async () => {
    const describeMusicForRequest = vi.fn(() =>
      Promise.resolve({ ...DUNE, title: "Pink Floyd", artist: "Pink Floyd" }),
    );
    const { ask } = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      service: aWillingKeeper,
      describeMusicForRequest,
      libraries: [FILMS, MUSIC],
    });

    sent.length = 0;

    expect(
      (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
    ).toBe(403);

    const made = await ask("/api/requests/media", "POST", {
      kind: "artist",
      musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
      releaseTypes: ["album", "live"],
    });

    expect(made.status).toBe(201);
    expect(describeMusicForRequest).toHaveBeenCalledWith(
      "83d91898-7763-47d7-b03b-b92132375c47",
      "artist",
    );
    expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({
      kind: "artist",
      tmdbId: null,
      musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
      releaseTypes: ["album", "live"],
      libraryId: MUSIC.id,
      libraryPath: "/media/Music",
      catalogue: { title: "Pink Floyd", artist: "Pink Floyd" },
    });

    const filmsOnly = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      describeMusicForRequest,
      libraries: [FILMS, MUSIC],
    });

    expect(
      (
        await filmsOnly.ask("/api/requests/media", "POST", {
          kind: "artist",
          musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
        })
      ).status,
    ).toBe(403);

    const nowhere = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      service: aWillingKeeper,
      describeMusicForRequest,
    });

    expect(
      await (
        await nowhere.ask("/api/requests/media", "POST", {
          kind: "album",
          musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
        })
      ).json(),
    ).toMatchObject({ error: "There’s no music library to put it in." });
  });

  it("refuses a song where no source the service has can fetch one on its own", async () => {
    const { ask, readStatus, requests } = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      service: aWillingKeeper,
      libraries: [MUSIC],
    });
    const songAsked = async (fetchesSongs: boolean) => {
      readStatus.mockResolvedValue({ kind: "answered", status: { ...A_STATUS, fetchesSongs } });
      await requests?.check();

      return (
        await ask("/api/requests/media", "POST", {
          kind: "song",
          musicBrainzId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
          albumMusicBrainzId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        })
      ).json();
    };

    expect(await songAsked(false)).toMatchObject({ code: "error.server.noSourceFetchesSongs" });
    expect(await songAsked(true)).toMatchObject({
      code: "error.server.thatSongCannotBeFoundOnItsOwn",
    });
  });

  it("searches MusicBrainz for artists and albums, for whoever may ask", async () => {
    const hit: MusicCatalogueHit = {
      kind: "artist",
      musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
      title: "Pink Floyd",
      artist: null,
      disambiguation: "UK rock band",
      type: null,
      year: 1965,
      coverUrl: null,
    };
    const searchMusicCatalogue = vi.fn(() => Promise.resolve([hit]));
    const asking = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      searchMusicCatalogue,
    });

    const found = await asking.ask("/api/requests/catalogue/music?query=pink%20floyd&kind=artist");

    expect(found.status).toBe(200);
    expect(await found.json()).toEqual([hit]);
    expect(searchMusicCatalogue).toHaveBeenCalledWith("pink floyd", "artist");

    const nobody = await build({ isOn: true, searchMusicCatalogue });

    expect(
      (await nobody.ask("/api/requests/catalogue/music?query=pink%20floyd&kind=artist")).status,
    ).toBe(403);
  });

  it("says why MusicBrainz found nothing where it was failing", async () => {
    const asking = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      searchMusicCatalogue: () => {
        troubleWatch.report({ source: "MusicBrainz", reason: "faulty" });

        return Promise.resolve([]);
      },
    });

    const found = await asking.ask("/api/requests/catalogue/music?query=pink%20floyd&kind=artist");

    expect(found.status).toBe(503);
    expect(await found.json()).toMatchObject({ code: "error.sources.sourceIsHavingProblems" });
  });

  it("finds the albums of a playlist’s missing songs, standing against the requests, for whoever may ask", async () => {
    const hit: MusicCatalogueHit = {
      kind: "album",
      musicBrainzId: "fa402a46-b4b1-40d6-8d3b-b051550eb687",
      title: "Isles",
      artist: "Bicep",
      disambiguation: null,
      type: "album",
      year: 2021,
      coverUrl: null,
    };
    const song = (title: string, album: string) => ({
      title,
      artist: "Bicep",
      album,
      releaseId: null,
      coverUrl: `/cover/${album}`,
    });
    const playlistId = "00000000-0000-4000-8000-00000000d0d0";
    const matched: MissingAlbumMatcher["match"] = vi.fn((_viewer, asked: string) =>
      Promise.resolve(
        asked === playlistId
          ? {
              isMatching: true,
              hasFailed: false,
              albums: [
                { key: "a", song: song("Apricots", "Isles"), songCount: 2, hit },
                { key: "b", song: song("Nowhere", "Unknown"), songCount: 1, hit: null },
                { key: "c", song: song("Glue", "Bicep"), songCount: 1, hit: undefined },
              ],
            }
          : null,
      ),
    );
    const missingAlbums: MissingAlbumMatcher = { match: matched, settle: matched };
    const asking = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      missingAlbums,
    });

    const found = await asking.ask(`/api/requests/missing-albums/${playlistId}`, "POST");

    expect(found.status).toBe(200);
    expect(await found.json()).toMatchObject({
      isMatching: true,
      albums: [
        {
          key: "a",
          title: "Isles",
          artist: "Bicep",
          coverUrl: "/cover/Isles",
          songCount: 2,
          isMatched: true,
          found: { id: hit.musicBrainzId, subtitle: "Bicep", standing: { status: "askable" } },
        },
        { key: "b", isMatched: true, found: null },
        { key: "c", isMatched: false, found: null },
      ],
    });
    expect(
      (
        await asking.ask(
          "/api/requests/missing-albums/00000000-0000-4000-8000-00000000ffff",
          "POST",
        )
      ).status,
    ).toBe(404);

    const nobody = await build({ isOn: true, missingAlbums });

    expect((await nobody.ask(`/api/requests/missing-albums/${playlistId}`, "POST")).status).toBe(
      403,
    );
  });

  it("says where each season stands against what has already been asked", async () => {
    const anEpisode = (id: string, season: number, episode: number, state: "filed" | "wanted") => ({
      id,
      musicBrainzId: null,
      season,
      episode,
      title: "",
      airDate: null,
      state,
      problem: null,
      problemCode: null,
      releaseTitle: null,
      downloadId: null,
      filePath: null,
      score: null,
      downloadedBytes: null,
      downloadSeconds: null,
      lastSearchedAt: null,
      updatedAt: "2026-09-19T00:00:00.000Z",
    });

    const asking = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: (url: string, init: { method?: string }) =>
        url.endsWith("/api/requests") && (init.method ?? "GET") === "GET"
          ? Response.json([
              {
                ...REQUEST,
                kind: "series",
                tmdbId: 95396,
                items: [
                  anEpisode("7c9e6679-7425-40de-944b-e07fc1f90ae7", 1, 1, "filed"),
                  anEpisode("1b4e28ba-2fa1-11d2-883f-0016d3cca427", 1, 2, "wanted"),
                ],
              },
              { ...REQUEST, kind: "series", tmdbId: 1399, items: [] },
            ])
          : Response.json({}),
      describeForRequest: () =>
        Promise.resolve({
          ...DUNE,
          episodes: [
            { season: 1, episode: 1, title: "", airDate: "2022-02-18" },
            { season: 1, episode: 2, title: "", airDate: "2022-02-25" },
            { season: 2, episode: 1, title: "", airDate: null },
          ],
        }),
    });

    expect(await (await asking.ask("/api/requests/catalogue/series/95396/seasons")).json()).toEqual(
      [
        { season: 1, episodeCount: 2, firstAired: "2022-02-18", standing: "partly" },
        { season: 2, episodeCount: 1, firstAired: null, standing: "askable" },
      ],
    );
  });

  it("says a season the library already holds is here, whoever fetched it, and what it is matched to", async () => {
    const asking = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: {
        ...NO_DISCOVERY,
        lookup: {
          ...NO_DISCOVERY.lookup,
          matchedSeasons: () =>
            Promise.resolve(new Map([[1, { title: "The Revival", year: 2024 }]])),
          episodesHeld: (tmdbId: string) =>
            Promise.resolve(tmdbId === "95396" ? new Map([[1, 2]]) : new Map<number, number>()),
        },
      },
      describeForRequest: () =>
        Promise.resolve({
          ...DUNE,
          episodes: [
            { season: 1, episode: 1, title: "", airDate: "2022-02-18" },
            { season: 1, episode: 2, title: "", airDate: "2022-02-25" },
            { season: 2, episode: 1, title: "", airDate: null },
          ],
        }),
    });

    expect(await (await asking.ask("/api/requests/catalogue/series/95396/seasons")).json()).toEqual(
      [
        {
          season: 1,
          episodeCount: 2,
          firstAired: "2022-02-18",
          standing: "library",
          matchedTo: { title: "The Revival", year: 2024 },
        },
        { season: 2, episodeCount: 1, firstAired: null, standing: "askable" },
      ],
    );
  });

  it("lists the seasons a series has for whoever may ask", async () => {
    const asking = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      describeForRequest: () =>
        Promise.resolve({
          ...DUNE,
          episodes: [
            { season: 1, episode: 1, title: "", airDate: "2022-02-18" },
            { season: 0, episode: 1, title: "", airDate: null },
          ],
        }),
    });

    expect(await (await asking.ask("/api/requests/catalogue/series/95396/seasons")).json()).toEqual(
      [
        { season: 0, episodeCount: 1, firstAired: null, standing: "askable" },
        { season: 1, episodeCount: 1, firstAired: "2022-02-18", standing: "askable" },
      ],
    );

    const unknown = await build({ isOn: true, granted: ["requests.ask"], service: aWillingKeeper });

    expect((await unknown.ask("/api/requests/catalogue/series/1/seasons")).status).toBe(404);

    const nobody = await build({ isOn: true, service: aWillingKeeper });

    expect((await nobody.ask("/api/requests/catalogue/series/1/seasons")).status).toBe(403);
  });

  it("searches by hand before asking, and asks with the release picked, for whoever manages", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.manage", "requests.ask"],
      service: aWillingKeeper,
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;

    expect(
      (await ask("/api/requests/media/releases", "POST", { kind: "film", tmdbId: 1 })).status,
    ).toBe(200);
    expect(sent.map(({ method, url }) => `${method} ${url}`)).toEqual([
      "GET http://requests:8421/api/profiles",
      "POST http://requests:8421/api/requests/releases",
    ]);

    sent.length = 0;

    const made = await ask("/api/requests/media", "POST", {
      kind: "film",
      tmdbId: 438631,
      isPickedByHand: true,
      release: RELEASE,
    });

    expect(made.status).toBe(201);
    expect(sent.map(({ method, url }) => `${method} ${url}`)).toEqual([
      "GET http://requests:8421/api/profiles",
      "POST http://requests:8421/api/requests",
      `POST http://requests:8421/api/requests/${REQUEST.id}/pick`,
    ]);
    expect(JSON.parse(bodySentTo("/api/requests"))).not.toHaveProperty("release");
  });

  it("says a release picked on asking could not be fetched, and keeps picking to managers", async () => {
    const picking = await build({
      isOn: true,
      granted: ["requests.manage", "requests.ask"],
      service: (url, init) =>
        url.endsWith("/pick")
          ? new Response(JSON.stringify({ error: "No torrent client is set up" }), { status: 400 })
          : aWillingKeeper(url, init),
      describeForRequest: () => Promise.resolve(DUNE),
    });

    expect(
      await (
        await picking.ask("/api/requests/media", "POST", {
          kind: "film",
          tmdbId: 438631,
          release: RELEASE,
        })
      ).json(),
    ).toMatchObject({
      error:
        "The request was made, but that release couldn’t be downloaded: No torrent client is set up",
    });

    const asking = await build({ isOn: true, granted: ["requests.ask"], service: aWillingKeeper });

    expect(
      (
        await asking.ask("/api/requests/media", "POST", {
          kind: "film",
          tmdbId: 1,
          isPickedByHand: true,
        })
      ).status,
    ).toBe(403);
    expect(
      (await asking.ask("/api/requests/media/releases", "POST", { kind: "film", tmdbId: 1 }))
        .status,
    ).toBe(403);
  });

  it("refuses asking to somebody who may not ask", async () => {
    const { ask } = await build({ isOn: true, service: aWillingKeeper });

    expect((await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 1 })).status).toBe(
      403,
    );
  });

  it("shows somebody who asks only their own requests, and an approver every one", async () => {
    const asker = await build({ isOn: true, granted: ["requests.ask"], service: aWillingKeeper });
    const approver = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: aWillingKeeper,
    });

    expect(await (await asker.ask("/api/requests/media")).json()).toEqual([]);
    expect(await (await approver.ask("/api/requests/media")).json()).toHaveLength(2);
  });

  it("lists requests for single songs only to an app that says it reads them", async () => {
    const song = {
      ...REQUEST,
      id: "7d444840-9dc0-11d1-b245-5ffdce74fad2",
      kind: "song",
      tmdbId: null,
      musicBrainzId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
    };
    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: (url, init) =>
        url.endsWith("/api/requests") && (init.method ?? "GET") === "GET"
          ? Response.json([REQUEST, song])
          : aWillingKeeper(url, init),
    });
    const kindsOf = async (path: string) =>
      MediaRequestSchema.array()
        .parse(await (await ask(path)).json())
        .map((request) => request.kind);

    expect(await kindsOf("/api/requests/media")).toEqual(["film"]);
    expect(await kindsOf("/api/requests/media?songs=true")).toEqual(["film", "song"]);
  });

  it("approves and refuses for whoever approves, saying so", async () => {
    const published = vi.fn<(occurrence: WebhookOccurrence) => Promise<void>>(() =>
      Promise.resolve(),
    );
    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: aWillingKeeper,
      events: { publish: published },
    });

    expect((await ask(`/api/requests/media/${REQUEST.id}/approve`, "POST")).status).toBe(200);
    expect(
      (await ask(`/api/requests/media/${REQUEST.id}/refuse`, "POST", { reason: "No room" })).status,
    ).toBe(200);
    const said = published.mock.calls.map(([occurrence]) => occurrence);

    expect(said.find((one) => one.event === "requests.approved")).toMatchObject({
      data: { title: "Dune", approvedBy: "Marques", request: { title: "Dune" } },
    });
    expect(said.find((one) => one.event === "requests.refused")).toMatchObject({
      data: { title: "Dune", reason: "No room", request: { title: "Dune" } },
    });
    expect((await ask(`/api/requests/media/${REQUEST.id}/retry`, "POST")).status).toBe(403);
  });

  it("decides several at once, saying which could not be", async () => {
    const stubborn = (url: string, init: { method?: string; body?: string }): Response =>
      url.includes(`${SECOND_ID}/approve`)
        ? Response.json({ error: "No such request." }, { status: 404 })
        : aWillingKeeper(url, init);

    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: stubborn,
    });

    const decided = await ask("/api/requests/media/decide", "POST", {
      ids: [REQUEST.id, SECOND_ID],
      decision: "approve",
    });

    expect(decided.status).toBe(200);
    expect(await decided.json()).toMatchObject({
      decided: [{ id: REQUEST.id }],
      refused: [{ id: SECOND_ID }],
    });

    const asker = await build({ isOn: true, granted: ["requests.ask"], service: aWillingKeeper });

    expect(
      (
        await asker.ask("/api/requests/media/decide", "POST", {
          ids: [REQUEST.id],
          decision: "refuse",
          reason: "No room",
        })
      ).status,
    ).toBe(403);
  });

  it("lists what a request will not try again, and lets it be tried again", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: aWillingKeeper,
    });

    expect(await (await ask(`/api/requests/media/${REQUEST.id}/blocklist`)).json()).toMatchObject([
      { title: "Dune.2021.2160p", reason: "It stalled" },
    ]);

    sent.length = 0;

    const lifted = await ask(
      `/api/requests/media/${REQUEST.id}/blocklist/9f2504e0-4f89-41d3-9a0c-0305e82c3309`,
      "DELETE",
    );

    expect(lifted.status).toBe(204);
    expect(sent.at(-1)?.method).toBe("DELETE");

    const asker = await build({ isOn: true, granted: ["requests.ask"], service: aWillingKeeper });

    expect((await asker.ask(`/api/requests/media/${REQUEST.id}/blocklist`)).status).toBe(403);
  });

  it("tells the requests service what the library already holds of a series asked for", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      libraries: [FILMS, SHOWS],
      discovery: HOLDING_A_SHOW,
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;

    expect((await ask("/api/requests/media", "POST", { kind: "series", tmdbId: 42 })).status).toBe(
      201,
    );
    expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({
      libraryId: SHOWS.id,
      held: {
        mediaId: "show",
        episodes: [{ season: 1, episode: 1 }],
        folder: "/media/Shows/Show",
        seasonFolders: [{ season: 1, folder: "/media/Shows/Show/Season 1" }],
      },
    });
  });

  it("names no folder to file into where the library keeps new episodes apart", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      libraries: [{ ...SHOWS, keepsShowsTogether: false }],
      discovery: HOLDING_A_SHOW,
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;
    await ask("/api/requests/media", "POST", { kind: "series", tmdbId: 42 });

    expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({
      held: { episodes: [{ season: 1, episode: 1 }], folder: null, seasonFolders: [] },
    });
  });

  it("tells the requests service what the library holds when a series’ seasons change", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: (url, init) =>
        url.endsWith(`/api/requests/${REQUEST.id}`) && (init.method ?? "GET") === "GET"
          ? Response.json({ ...REQUEST, kind: "series", tmdbId: 42, libraryId: SHOWS.id })
          : aWillingKeeper(url, init),
      libraries: [SHOWS],
      discovery: HOLDING_A_SHOW,
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;

    expect(
      (await ask(`/api/requests/media/${REQUEST.id}`, "PATCH", { seasons: [1, 2] })).status,
    ).toBe(200);
    expect(JSON.parse(sent.at(-1)?.body ?? "{}")).toMatchObject({
      change: { seasons: [1, 2] },
      held: { mediaId: "show", folder: "/media/Shows/Show" },
    });
  });

  it("files into the library a request is moved to, and refuses one there is not", async () => {
    const UHD = {
      ...FILMS,
      id: "films-4k",
      path: "/media/Films 4K",
      requestPath: "/media/Films 4K/New",
    };
    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: aWillingKeeper,
      libraries: [FILMS, UHD],
    });

    sent.length = 0;

    expect(
      (await ask(`/api/requests/media/${REQUEST.id}`, "PATCH", { libraryId: UHD.id })).status,
    ).toBe(200);
    expect(JSON.parse(sent.at(-1)?.body ?? "{}")).toMatchObject({
      change: { libraryId: UHD.id, libraryPath: "/media/Films 4K/New" },
    });
    expect(
      (await ask(`/api/requests/media/${REQUEST.id}`, "PATCH", { libraryId: "elsewhere" })).status,
    ).toBe(404);
  });

  it("changes the seasons asked for with what the catalogue says now", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: aWillingKeeper,
      describeForRequest: () => Promise.resolve(DUNE),
    });

    sent.length = 0;

    expect((await ask(`/api/requests/media/${REQUEST.id}`, "PATCH", { seasons: [1] })).status).toBe(
      200,
    );
    expect(JSON.parse(sent.at(-1)?.body ?? "{}")).toMatchObject({
      change: { seasons: [1] },
      catalogue: { title: "Dune" },
    });
    expect(
      (await ask(`/api/requests/media/${REQUEST.id}`, "PATCH", { isPickedByHand: true })).status,
    ).toBe(200);
  });

  it("passes on a request the service does not have when changing its seasons", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.approve"],
      service: () => new Response(JSON.stringify({ error: "No such request." }), { status: 404 }),
    });

    expect((await ask(`/api/requests/media/${REQUEST.id}`, "PATCH", { seasons: [1] })).status).toBe(
      404,
    );
  });

  it("retries, searches by hand, picks, removes, and searches for everything missing, for whoever manages requesting", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.manage"],
      service: aWillingKeeper,
    });

    expect((await ask(`/api/requests/media/${REQUEST.id}/retry`, "POST")).status).toBe(200);
    expect((await ask(`/api/requests/media/${REQUEST.id}/releases`)).status).toBe(200);
    expect(await (await ask(`/api/requests/media/${REQUEST.id}/log`)).json()).toMatchObject([
      { message: "Searched." },
    ]);
    expect(
      (await ask(`/api/requests/media/${REQUEST.id}/pick`, "POST", { release: RELEASE })).status,
    ).toBe(200);
    expect((await ask(`/api/requests/media/${REQUEST.id}`, "DELETE")).status).toBe(204);
    expect(await (await ask("/api/requests/media/missing", "POST")).json()).toEqual({
      searched: 1,
      startedAt: "2026-09-19T00:00:00.000Z",
    });
  });

  it("lists and picks a handed-off request’s releases through its app once the admin says so", async () => {
    const { ask } = await build({
      isOn: true,
      isAdministrator: true,
      service: (url, init) =>
        url.endsWith(`/api/requests/${REQUEST.id}`)
          ? Response.json({ ...REQUEST, isHandedOff: true })
          : aWillingKeeper(url, init),
    });
    const asked = () => sent.map(({ method, url }) => `${method} ${url}`);

    sent.length = 0;

    expect((await ask(`/api/requests/media/${REQUEST.id}/releases`)).status).toBe(200);
    expect(asked()).toContain(`GET http://requests:8421/api/requests/${REQUEST.id}/releases`);

    expect(
      await (await ask("/api/admin/settings", "PATCH", { controlsConnectedApps: true })).json(),
    ).toMatchObject({ controlsConnectedApps: true });

    sent.length = 0;

    expect((await ask(`/api/requests/media/${REQUEST.id}/releases`)).status).toBe(200);
    expect(
      (await ask(`/api/requests/media/${REQUEST.id}/pick`, "POST", { release: RELEASE })).status,
    ).toBe(200);
    expect(asked()).toEqual(
      expect.arrayContaining([
        `GET http://requests:8421/api/requests/${REQUEST.id}/hand-off/releases`,
        `POST http://requests:8421/api/requests/${REQUEST.id}/hand-off/pick`,
      ]),
    );
    expect(asked()).not.toContain(`POST http://requests:8421/api/requests/${REQUEST.id}/pick`);
  });

  it("works a handed-off request’s downloads, blocklist and following through its app once the admin says so, letting the app go before removing it", async () => {
    const handedOff = (url: string, init: { method?: string; body?: string }): Response => {
      const method = init.method ?? "GET";

      if (method === "GET" && url.endsWith(`/api/requests/${REQUEST.id}`)) {
        sent.push({ method, url, body: init.body });

        return Response.json({ ...REQUEST, isHandedOff: true });
      }

      if (url.endsWith("/hand-off/downloads") || url.endsWith("/hand-off/blocklist")) {
        sent.push({ method, url, body: init.body });

        return Response.json([]);
      }

      if (url.endsWith("/hand-off/release")) {
        sent.push({ method, url, body: init.body });

        return new Response(null, { status: 204 });
      }

      return aWillingKeeper(url, init);
    };
    const { ask } = await build({ isOn: true, isAdministrator: true, service: handedOff });
    const media = `/api/requests/media/${REQUEST.id}`;
    const handOff = `http://requests:8421/api/requests/${REQUEST.id}/hand-off`;
    const asked = () => sent.map(({ method, url }) => `${method} ${url}`);

    sent.length = 0;

    expect(await (await ask(`${media}/hand-off/downloads`)).json()).toEqual([]);
    expect(asked().filter((line) => line.includes("/hand-off/"))).toEqual([]);

    await ask("/api/admin/settings", "PATCH", { controlsConnectedApps: true });
    sent.length = 0;

    expect((await ask(`${media}/hand-off/downloads`)).status).toBe(200);
    expect((await ask(`${media}/blocklist`)).status).toBe(200);
    expect((await ask(`${media}/blocklist/3`, "DELETE")).status).toBe(204);
    expect(
      (
        await ask(`${media}/downloads/5/stop`, "POST", {
          next: "another",
          isDeletingFiles: true,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await ask(`${media}/follow`, "POST", {
          itemIds: ["0b1d2c3e-4f56-4a78-9b01-23456789abcd"],
          isFollowed: false,
        })
      ).status,
    ).toBe(200);
    expect((await ask(`${media}/refuse`, "POST", { reason: "No room" })).status).toBe(200);
    expect(asked().at(-2)).toBe(`POST ${handOff}/release`);
    expect(asked().at(-1)).toBe(`POST http://requests:8421/api/requests/${REQUEST.id}/refuse`);
    expect((await ask(media, "DELETE")).status).toBe(204);
    expect(asked()).toEqual(
      expect.arrayContaining([
        `GET ${handOff}/downloads`,
        `GET ${handOff}/blocklist`,
        `DELETE ${handOff}/blocklist/3`,
        `POST ${handOff}/downloads/5/stop`,
        `POST ${handOff}/follow`,
        `POST ${handOff}/release`,
      ]),
    );
    expect(asked().indexOf(`POST ${handOff}/release`)).toBeLessThan(
      asked().findIndex(
        (line) => line.startsWith("DELETE") && line.includes(`/requests/${REQUEST.id}?`),
      ),
    );
    expect(asked()).not.toContain(`GET http://requests:8421/api/requests/${REQUEST.id}/blocklist`);
  });

  it("stops a download and follows episodes, for whoever manages requesting", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.manage"],
      service: aWillingKeeper,
    });

    sent.length = 0;

    expect(
      (
        await ask(`/api/requests/media/${REQUEST.id}/downloads/d1/stop`, "POST", {
          next: "byHand",
        })
      ).status,
    ).toBe(200);
    expect(JSON.parse(bodySentTo("/downloads/d1/stop"))).toEqual({
      next: "byHand",
      isDeletingFiles: true,
    });
    expect(
      (
        await ask(`/api/requests/media/${REQUEST.id}/follow`, "POST", {
          itemIds: [REQUEST.id],
          isFollowed: false,
        })
      ).status,
    ).toBe(200);

    const asker = await build({ isOn: true, granted: ["requests.ask"], service: aWillingKeeper });

    expect(
      (
        await asker.ask(`/api/requests/media/${REQUEST.id}/downloads/d1/stop`, "POST", {
          next: "byHand",
        })
      ).status,
    ).toBe(403);
  });

  it("removes a request with its downloads, and its files where asked, reading the library again", async () => {
    const scans: string[] = [];
    const { ask } = await build({
      isOn: true,
      granted: ["requests.manage"],
      service: (url, init) => {
        if (!url.endsWith("/files/delete")) {
          return aWillingKeeper(url, init);
        }

        sent.push({ method: init.method ?? "GET", url, body: init.body });

        return Response.json({ folders: ["/media/Films/Film (2021)"] });
      },
      onScan: (libraryId) => {
        scans.push(libraryId);
      },
    });

    sent.length = 0;

    expect((await ask(`/api/requests/media/${REQUEST.id}`, "DELETE")).status).toBe(204);
    expect(sent.at(-1)?.method).toBe("DELETE");
    expect(sent.at(-1)?.url).toContain("deleteDownloads=true");

    expect((await ask(`/api/requests/media/${REQUEST.id}?deleteFiles=true`, "DELETE")).status).toBe(
      204,
    );
    expect(sent.map((one) => one.url)).toEqual(
      expect.arrayContaining([expect.stringContaining("/files/delete")]),
    );
    expect(scans).toEqual([REQUEST.libraryId]);
  });

  it("lists the Catalogue and a title’s files, for whoever manages requesting", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.manage"],
      service: aWillingKeeper,
      discovery: {
        ...NO_DISCOVERY,
        lookup: {
          ...NO_DISCOVERY.lookup,
          heldTitles: () =>
            Promise.resolve([
              {
                kind: "film",
                id: "film-1",
                libraryId: FILMS.id,
                catalogueId: "1",
                title: "Held Film",
                subtitle: null,
                year: 2020,
                art: { kind: "media", id: "film-1" },
                held: 1,
                isAudio: false,
                addedAt: null,
              },
            ]),
          titleFiles: (kind, catalogueId) =>
            Promise.resolve({
              folder: `/media/${kind}/${catalogueId}`,
              files: [],
            }),
        },
      },
    });

    const { entries } = CatalogueListingSchema.parse(
      await (await ask("/api/admin/requests/catalogue")).json(),
    );

    expect(entries.find((one) => one.key === "film:1")?.status).toBe("notFollowed");
    expect(entries.some((one) => one.requestId === REQUEST.id)).toBe(true);
    expect(
      await (await ask("/api/admin/requests/catalogue/files?kind=series&catalogueId=9")).json(),
    ).toEqual({ folder: "/media/series/9", files: [] });

    const asker = await build({ isOn: true, granted: ["requests.ask"], service: aWillingKeeper });

    expect((await asker.ask("/api/admin/requests/catalogue")).status).toBe(403);
  });

  const DISCOVERY: Discovery = {
    ...NO_DISCOVERY,
    genres: (kind) =>
      Promise.resolve(
        kind === "movie"
          ? [
              { id: "28", name: "Action" },
              { id: "878", name: "Science Fiction" },
            ]
          : [{ id: "18", name: "Drama" }],
      ),
    browse: ({ list, kind, filters }) =>
      Promise.resolve({
        matches:
          filters?.genre === "878"
            ? [
                {
                  externalId: "438631",
                  kind,
                  title: "Dune",
                  year: 2021,
                  overview: null,
                  posterUrl: null,
                },
              ]
            : list === "trending" && kind === "movie"
              ? [
                  {
                    externalId: "438631",
                    kind,
                    title: "Dune",
                    year: 2021,
                    overview: null,
                    posterUrl: null,
                  },
                ]
              : [],
        hasMore: list === "trending",
      }),
    studios: () =>
      Promise.resolve([
        {
          id: "2",
          name: "Walt Disney Pictures",
          logoUrl: "https://p/d.png",
          lightLogoUrl: "https://p/d-light.png",
        },
      ]),
    charts: () =>
      Promise.resolve({
        albums: [{ id: "deezer-7", title: "Pylon", artist: "Band", coverUrl: null }],
        artists: [],
      }),
    describeTitle: (tmdbId) =>
      Promise.resolve(
        tmdbId === "438631"
          ? {
              title: "Dune",
              year: 2021,
              overview: "Spice.",
              posterUrl: null,
              backdropUrl: null,
              genres: ["Science Fiction"],
              runtimeMinutes: 155,
              cast: [],
              trailerKey: null,
            }
          : null,
      ),
    lookup: {
      ...NO_DISCOVERY.lookup,
      films: (ids) => Promise.resolve(new Map(ids.includes("1") ? [["1", "media-1"]] : [])),
    },
  };

  it("shelves what a viewer may ask for, saying where each title stands", async () => {
    const films = await build({
      isOn: true,
      libraries: [FILMS, SHOWS, MUSIC, BOOKS],
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });
    const discovered = z
      .object({
        shelves: z.array(
          z.object({
            id: z.string(),
            titles: z.array(z.object({ standing: z.object({ status: z.string() }) })),
          }),
        ),
        studios: z.array(z.object({ id: z.string() })),
      })
      .parse(await (await films.ask("/api/requests/discover")).json());

    expect(discovered.shelves.map((shelf) => shelf.id)).toEqual(["trending-films"]);
    expect(discovered.shelves[0]?.titles[0]?.standing.status).toBe("requested");
    expect(discovered.studios).toEqual([{ id: "2" }]);

    const music = await build({
      isOn: true,
      libraries: [FILMS, SHOWS, MUSIC, BOOKS],
      granted: ["requests.askMusic"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect(await (await music.ask("/api/requests/discover")).json()).toMatchObject({
      shelves: [
        { id: "popular-albums", titles: [{ id: "deezer-7", standing: { status: "askable" } }] },
      ],
      studios: [],
    });

    const nobody = await build({ isOn: true, service: aWillingKeeper, discovery: DISCOVERY });

    expect((await nobody.ask("/api/requests/discover")).status).toBe(403);
  });

  it("shelves, browses and finds nothing of a kind no library takes requests for", async () => {
    const { ask } = await build({
      isOn: true,
      libraries: [{ ...FILMS, takesRequests: false }, MUSIC],
      granted: ["requests.ask", "requests.askMusic"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect(await (await ask("/api/requests/discover")).json()).toMatchObject({
      shelves: [{ id: "popular-albums" }],
      studios: [],
    });
    expect(
      await (await ask("/api/requests/catalogue/browse?kind=film&list=trending&page=1")).json(),
    ).toEqual({ titles: [], page: 1, hasMore: false });
    expect(await (await ask("/api/requests/catalogue/search?query=dune&kind=film")).json()).toEqual(
      [],
    );
  });

  it("browses a whole list a page at a time, saying whether there is more", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect(
      await (await ask("/api/requests/catalogue/browse?kind=film&list=trending&page=1")).json(),
    ).toMatchObject({
      titles: [{ id: "438631", standing: { status: "requested" } }],
      page: 1,
      hasMore: true,
    });
    expect(
      await (await ask("/api/requests/catalogue/browse?kind=series&list=popular")).json(),
    ).toMatchObject({ titles: [], hasMore: false });

    const music = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect((await music.ask("/api/requests/catalogue/browse?kind=film&list=popular")).status).toBe(
      403,
    );
  });

  it("narrows a whole list by genre, years and rating, passing them to the catalogue", async () => {
    const browse = vi.fn<Discovery["browse"]>(() =>
      Promise.resolve({ matches: [], hasMore: false }),
    );
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: { ...DISCOVERY, browse },
    });

    await ask(
      "/api/requests/catalogue/browse?kind=film&list=popular&genre=878&yearFrom=1990&yearTo=1999&minRating=7",
    );

    expect(browse).toHaveBeenCalledWith({
      list: "popular",
      kind: "movie",
      page: 1,
      studio: null,
      filters: { genre: "878", yearFrom: 1990, yearTo: 1999, minRating: 7 },
    });
  });

  it("narrows nothing where nothing was asked", async () => {
    const browse = vi.fn<Discovery["browse"]>(() =>
      Promise.resolve({ matches: [], hasMore: false }),
    );
    const { ask } = await build({
      isOn: true,
      libraries: [FILMS, SHOWS, MUSIC, BOOKS],
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: { ...DISCOVERY, browse },
    });

    await ask("/api/requests/catalogue/browse?kind=series&list=trending");

    expect(browse).toHaveBeenCalledWith(expect.objectContaining({ filters: {} }));
  });

  it("refuses a genre that is not an id, and a rating past the top of the scale", async () => {
    const { ask } = await build({
      isOn: true,
      libraries: [FILMS, SHOWS, MUSIC, BOOKS],
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect(
      (await ask("/api/requests/catalogue/browse?kind=film&list=popular&genre=action")).status,
    ).toBe(400);
    expect(
      (await ask("/api/requests/catalogue/browse?kind=film&list=popular&minRating=11")).status,
    ).toBe(400);
  });

  it("reads what a search finds a page at a time, past the shelf, saying whether there is more", async () => {
    const search = vi.fn<Discovery["search"]>(() =>
      Promise.resolve({
        matches: [
          {
            externalId: "438631",
            kind: "movie",
            title: "Dune",
            year: 2021,
            overview: null,
            posterUrl: null,
          },
        ],
        hasMore: true,
      }),
    );
    const { ask } = await build({
      isOn: true,
      libraries: [FILMS, SHOWS, MUSIC, BOOKS],
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: { ...DISCOVERY, search },
    });

    expect(
      await (await ask("/api/requests/catalogue/search/pages?query=dune&kind=film&page=2")).json(),
    ).toMatchObject({
      titles: [{ kind: "film", id: "438631", standing: { status: "requested" } }],
      page: 2,
      hasMore: true,
    });
    expect(search).toHaveBeenCalledWith({ query: "dune", kind: "movie", page: 2 });

    await ask("/api/requests/catalogue/search/pages?query=dune&kind=series");

    expect(search).toHaveBeenLastCalledWith({ query: "dune", kind: "tv", page: 1 });
    expect((await ask("/api/requests/catalogue/search/pages?query=%20&kind=film")).status).toBe(
      400,
    );
    expect((await ask("/api/requests/catalogue/search/pages?query=dune&kind=book")).status).toBe(
      400,
    );
  });

  it("reads no further for a kind nobody may ask for, or that no library takes", async () => {
    const search = vi.fn<Discovery["search"]>(() =>
      Promise.resolve({ matches: [], hasMore: false }),
    );
    const music = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      service: aWillingKeeper,
      discovery: { ...DISCOVERY, search },
    });

    expect(
      (await music.ask("/api/requests/catalogue/search/pages?query=dune&kind=film")).status,
    ).toBe(403);

    const { ask } = await build({
      isOn: true,
      libraries: [{ ...FILMS, takesRequests: false }, MUSIC],
      granted: ["requests.ask", "requests.askMusic"],
      service: aWillingKeeper,
      discovery: { ...DISCOVERY, search },
    });

    expect(
      await (await ask("/api/requests/catalogue/search/pages?query=dune&kind=film&page=3")).json(),
    ).toEqual({ titles: [], page: 3, hasMore: false });
    expect(search).not.toHaveBeenCalled();
  });

  it("lists the genres a list can be narrowed to, for films and for series", async () => {
    const { ask } = await build({
      isOn: true,
      libraries: [FILMS, SHOWS, MUSIC, BOOKS],
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect(await (await ask("/api/requests/catalogue/genres?kind=film")).json()).toEqual([
      { id: "28", name: "Action" },
      { id: "878", name: "Science Fiction" },
    ]);
    expect(await (await ask("/api/requests/catalogue/genres?kind=series")).json()).toEqual([
      { id: "18", name: "Drama" },
    ]);
  });

  it("lists the genres only for somebody who may ask for films and series", async () => {
    const music = await build({
      isOn: true,
      granted: ["requests.askMusic"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect((await music.ask("/api/requests/catalogue/genres?kind=film")).status).toBe(403);
  });

  describe("books", () => {
    const PROJECT_HAIL_MARY = {
      openLibraryId: 21_277_329,
      title: "Project Hail Mary",
      author: "Andy Weir",
      year: 2021,
      coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
    };

    const WITH_BOOKS: Discovery = {
      ...DISCOVERY,
      bookShelves: () =>
        Promise.resolve([
          { id: "trending-books", title: "Trending books", books: [PROJECT_HAIL_MARY] },
        ]),
      searchBooks: (query) => Promise.resolve(query === "hail mary" ? [PROJECT_HAIL_MARY] : []),
      describeBook: (openLibraryId) =>
        Promise.resolve(
          openLibraryId === 21_277_329
            ? {
                title: "Project Hail Mary",
                year: 2021,
                overview: "A lone astronaut wakes up.",
                posterUrl: null,
                authors: ["Andy Weir"],
                subjects: ["Science fiction"],
              }
            : null,
        ),
    };

    it("asks for a book by its Open Library id, into the books library, as anybody who may ask for films can", async () => {
      const describeBookForRequest = vi.fn(() =>
        Promise.resolve({ ...DUNE, title: "Project Hail Mary", year: 2021, artist: "Andy Weir" }),
      );
      const { ask } = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
        describeBookForRequest,
        libraries: [FILMS, BOOKS],
      });

      sent.length = 0;

      const made = await ask("/api/requests/media", "POST", {
        kind: "book",
        openLibraryId: 21_277_329,
      });

      expect(made.status).toBe(201);
      expect(describeBookForRequest).toHaveBeenCalledWith(21_277_329);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({
        kind: "book",
        tmdbId: null,
        musicBrainzId: null,
        openLibraryId: 21_277_329,
        libraryId: BOOKS.id,
        libraryPath: "/media/Books",
        catalogue: { title: "Project Hail Mary", artist: "Andy Weir" },
      });
    });

    it("says there is no library of books to put it in, rather than filing it with the films", async () => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
        describeBookForRequest: () => Promise.resolve(DUNE),
      });

      expect(
        await (await ask("/api/requests/media", "POST", { kind: "book", openLibraryId: 1 })).json(),
      ).toMatchObject({ error: "There’s no books library to put it in." });
    });

    it("will not ask for a book by a TMDB id, nor for a film by an Open Library one", async () => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
        describeBookForRequest: () => Promise.resolve(DUNE),
        describeForRequest: () => Promise.resolve(DUNE),
        libraries: [FILMS, BOOKS],
      });

      expect((await ask("/api/requests/media", "POST", { kind: "book", tmdbId: 1 })).status).toBe(
        400,
      );
      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", openLibraryId: 1 })).status,
      ).toBe(400);
    });

    it("will not ask for a book where the catalogue does not know it", async () => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
        libraries: [FILMS, BOOKS],
      });

      expect(
        await (
          await ask("/api/requests/media", "POST", { kind: "book", openLibraryId: 99 })
        ).json(),
      ).toMatchObject({ error: "The catalogue doesn’t have that, or can’t be reached right now." });
    });

    it("shelves books for anybody who may ask for films, and for nobody who may not", async () => {
      const viewer = await build({
        isOn: true,
        libraries: [FILMS, SHOWS, MUSIC, BOOKS],
        granted: ["requests.ask"],
        service: aWillingKeeper,
        discovery: WITH_BOOKS,
      });

      const shelves = z
        .object({ shelves: z.array(z.object({ id: z.string() })) })
        .parse(await (await viewer.ask("/api/requests/discover")).json());

      expect(shelves.shelves.map((shelf) => shelf.id)).toContain("trending-books");

      const listener = await build({
        isOn: true,
        libraries: [FILMS, SHOWS, MUSIC, BOOKS],
        granted: ["requests.askMusic"],
        service: aWillingKeeper,
        discovery: WITH_BOOKS,
      });

      const heard = z
        .object({ shelves: z.array(z.object({ id: z.string() })) })
        .parse(await (await listener.ask("/api/requests/discover")).json());

      expect(heard.shelves.map((shelf) => shelf.id)).not.toContain("trending-books");
    });

    it("searches Open Library for a book, each saying where it stands", async () => {
      const { ask } = await build({
        isOn: true,
        libraries: [FILMS, SHOWS, MUSIC, BOOKS],
        granted: ["requests.ask"],
        service: aWillingKeeper,
        discovery: WITH_BOOKS,
      });

      expect(
        await (await ask("/api/requests/catalogue/search?query=hail%20mary&kind=book")).json(),
      ).toMatchObject([
        {
          kind: "book",
          id: "21277329",
          title: "Project Hail Mary",
          subtitle: "Andy Weir",
          standing: { status: "askable" },
        },
      ]);
    });

    it("says why it found no book where Open Library could not be reached", async () => {
      const { ask } = await build({
        isOn: true,
        libraries: [FILMS, SHOWS, MUSIC, BOOKS],
        granted: ["requests.ask"],
        service: aWillingKeeper,
        discovery: {
          ...WITH_BOOKS,
          searchBooks: () => {
            troubleWatch.report({ source: "Open Library", reason: "unreachable" });

            return Promise.resolve([]);
          },
        },
      });

      const response = await ask("/api/requests/catalogue/search?query=hail%20mary&kind=book");

      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        code: "error.sources.couldNotReachSource",
        values: { source: "Open Library" },
      });
    });

    it("says MusicBrainz was busy, rather than that it has no such album, where it could not be asked", async () => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.askMusic"],
        service: aWillingKeeper,
        discovery: {
          ...WITH_BOOKS,
          describeMusic: () => {
            troubleWatch.report({ source: "MusicBrainz", reason: "rateLimited" });

            return Promise.resolve(null);
          },
        },
      });

      const response = await ask(
        "/api/requests/catalogue/title/album/8a103b36-a632-425f-8980-da934b0c1eb3",
      );

      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        code: "error.sources.sourceIsLimitingHowOften",
        values: { source: "MusicBrainz" },
      });
    });

    it("says an album MusicBrainz answered for without trouble is not in the catalogue", async () => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.askMusic"],
        service: aWillingKeeper,
        discovery: { ...WITH_BOOKS, describeMusic: () => Promise.resolve(null) },
      });

      const response = await ask(
        "/api/requests/catalogue/title/album/8a103b36-a632-425f-8980-da934b0c1eb3",
      );

      expect(response.status).toBe(404);
    });

    it("describes a book with its authors and subjects", async () => {
      const { ask } = await build({
        isOn: true,
        libraries: [FILMS, SHOWS, MUSIC, BOOKS],
        granted: ["requests.ask"],
        service: aWillingKeeper,
        discovery: WITH_BOOKS,
      });

      expect(await (await ask("/api/requests/catalogue/title/book/21277329")).json()).toMatchObject(
        {
          kind: "book",
          title: "Project Hail Mary",
          authors: ["Andy Weir"],
          genres: ["Science fiction"],
        },
      );
      expect((await ask("/api/requests/catalogue/title/book/5")).status).toBe(404);
    });

    it("keeps books from somebody who may only ask for music", async () => {
      const { ask } = await build({
        isOn: true,
        granted: ["requests.askMusic"],
        service: aWillingKeeper,
        discovery: WITH_BOOKS,
      });

      expect((await ask("/api/requests/catalogue/search?query=hail%20mary&kind=book")).status).toBe(
        403,
      );
      expect((await ask("/api/requests/catalogue/title/book/21277329")).status).toBe(403);
    });

    it("lets whoever manages requesting say a request has been met by hand, and nobody else", async () => {
      const manager = await build({
        isOn: true,
        granted: ["requests.manage"],
        service: aWillingKeeper,
      });

      sent.length = 0;

      expect((await manager.ask(`/api/requests/media/${REQUEST.id}/fulfil`, "POST")).status).toBe(
        200,
      );
      expect(sent[0]).toMatchObject({
        method: "POST",
        url: `http://requests:8421/api/requests/${REQUEST.id}/fulfil`,
      });

      const asker = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
      });

      expect((await asker.ask(`/api/requests/media/${REQUEST.id}/fulfil`, "POST")).status).toBe(
        403,
      );
    });
  });

  it("reads the requests again before telling clients they changed, once the server hears they did", async () => {
    const happened: string[] = [];
    let hear = (): void => undefined;
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: (url, init) => {
        const answer = aWillingKeeper(url, init);

        if (!url.endsWith("/api/requests") || (init.method ?? "GET") !== "GET") {
          return answer;
        }

        return new Response(
          new ReadableStream({
            pull: async (controller) => {
              const text = await answer.text();

              happened.push("read");
              controller.enqueue(new TextEncoder().encode(text));
              controller.close();
            },
          }),
          { headers: { "content-type": "application/json" } },
        );
      },
      discovery: DISCOVERY,
      realtime: {
        publish: (topic) => {
          if (topic === "requests") {
            happened.push("told");
          }
        },
        recheck: () => Promise.resolve(),
        recheckAll: () => Promise.resolve(),
      },
      requestsHeard: {
        listen: (listener) => {
          hear = listener;
        },
      },
    });

    await ask("/api/requests/catalogue/title/film/438631");
    happened.length = 0;
    hear();

    await vi.waitFor(() => {
      expect(happened).toContain("told");
    });
    expect(happened).toEqual(["read", "told"]);
  });

  it("waits for a first read of the requests still under way, then reads them again, before telling clients", async () => {
    const happened: string[] = [];
    let hear = (): void => undefined;
    let release = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let reads = 0;
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: (url, init) => {
        const answer = aWillingKeeper(url, init);

        if (!url.endsWith("/api/requests") || (init.method ?? "GET") !== "GET") {
          return answer;
        }

        reads += 1;
        const isFirst = reads === 1;

        return new Response(
          new ReadableStream({
            pull: async (controller) => {
              if (isFirst) {
                await held;
              }

              const text = await answer.text();

              happened.push("read");
              controller.enqueue(new TextEncoder().encode(text));
              controller.close();
            },
          }),
          { headers: { "content-type": "application/json" } },
        );
      },
      discovery: DISCOVERY,
      realtime: {
        publish: (topic) => {
          if (topic === "requests") {
            happened.push("told");
          }
        },
        recheck: () => Promise.resolve(),
        recheckAll: () => Promise.resolve(),
      },
      requestsHeard: {
        listen: (listener) => {
          hear = listener;
        },
      },
    });

    const asked = ask("/api/requests/catalogue/title/film/438631");

    await vi.waitFor(() => {
      expect(reads).toBe(1);
    });
    hear();
    release();
    await asked;

    await vi.waitFor(() => {
      expect(happened).toContain("told");
    });
    expect(happened).toEqual(["read", "read", "told"]);
  });

  it("searches and describes titles to ask for, by what a viewer may ask for", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: aWillingKeeper,
      discovery: DISCOVERY,
    });

    expect(await (await ask("/api/requests/catalogue/title/film/438631")).json()).toMatchObject({
      title: "Dune",
      genres: ["Science Fiction"],
      standing: { status: "requested" },
      episodesOnTheWay: [],
    });
    expect((await ask("/api/requests/catalogue/title/film/2")).status).toBe(404);
    expect((await ask("/api/requests/catalogue/title/artist/deezer-2")).status).toBe(403);
    expect(
      (await ask("/api/requests/catalogue/search?query=pink%20floyd&kind=artist")).status,
    ).toBe(403);
    expect(await (await ask("/api/requests/catalogue/search?query=dune&kind=film")).json()).toEqual(
      [],
    );
  });

  it.each([
    { granted: ["requests.ask"] as const, seesOthers: false },
    { granted: ["requests.ask", "requests.viewAll"] as const, seesOthers: true },
  ])(
    "says how the downloads requests wait on are going, everybody’s where $granted may see them",
    async ({ granted, seesOthers }) => {
      const DOWNLOAD = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
      let owner = "";
      const { ask, accountId } = await build({
        isOn: true,
        granted: [...granted],
        service: (url) =>
          url.endsWith("/api/downloads")
            ? Response.json({
                clients: [],
                checkedAt: null,
                downloads: [
                  {
                    id: DOWNLOAD,
                    clientId: "0f8fad5b-d9cb-469f-a165-70867728950e",
                    clientName: "qBittorrent",
                    protocol: "torrent",
                    libraryKind: "movies",
                    title: "Dune",
                    indexerName: null,
                    state: "downloading",
                    problem: null,
                    problemCode: null,
                    progress: 0.5,
                    sizeBytes: 100,
                    doneBytes: 50,
                    downloadBytesPerSecond: 10,
                    uploadBytesPerSecond: null,
                    secondsLeft: 5,
                    seeds: null,
                    peers: null,
                    sentAt: "2026-09-19T00:00:00.000Z",
                    finishedAt: null,
                  },
                ],
              })
            : Response.json([
                {
                  ...REQUEST,
                  requestedBy: { id: owner, name: "Me" },
                  items: [
                    {
                      id: "1c6a7e2b-3d4f-4a5b-9c8d-7e6f5a4b3c2d",
                      musicBrainzId: null,
                      season: null,
                      episode: null,
                      title: "Dune",
                      airDate: null,
                      state: "downloading",
                      problem: null,
                      problemCode: null,
                      releaseTitle: "Dune",
                      downloadId: DOWNLOAD,
                      filePath: null,
                      score: null,
                      downloadedBytes: null,
                      downloadSeconds: null,
                      lastSearchedAt: null,
                      updatedAt: "2026-09-19T00:00:00.000Z",
                    },
                  ],
                },
              ]),
      });

      const going = [
        {
          downloadId: DOWNLOAD,
          state: "downloading",
          progress: 0.5,
          sizeBytes: 100,
          doneBytes: 50,
          downloadBytesPerSecond: 10,
          secondsLeft: 5,
        },
      ];

      owner = accountId;

      expect(await (await ask("/api/requests/progress")).json()).toEqual(going);

      owner = "someone-else";

      expect(await (await ask("/api/requests/progress")).json()).toEqual(seesOthers ? going : []);
    },
  );

  it("lets somebody cancel their own request until it is in the library, with its downloads", async () => {
    let owner = "";
    let state = "downloading";
    const deleted: string[] = [];
    const { ask, accountId } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: (url, init) => {
        if (init.method === "DELETE") {
          deleted.push(url);

          return new Response(null, { status: 204 });
        }

        return Response.json({ ...REQUEST, requestedBy: { id: owner, name: "Me" }, state });
      },
    });

    owner = accountId;

    expect((await ask(`/api/requests/media/${REQUEST.id}`, "DELETE")).status).toBe(204);
    expect(deleted[0]).toMatch(/\?deleteDownloads=true$/);

    state = "available";

    expect(await (await ask(`/api/requests/media/${REQUEST.id}`, "DELETE")).json()).toMatchObject({
      error: "It’s already in the library, so there’s nothing to cancel.",
    });

    owner = "someone-else";
    state = "wanted";

    expect((await ask(`/api/requests/media/${REQUEST.id}`, "DELETE")).status).toBe(404);
    expect(deleted).toHaveLength(1);
  });

  it("takes somebody off a request others want too, rather than cancelling it", async () => {
    const deleted: string[] = [];
    const { ask, accountId } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: (url, init) => {
        if (init.method === "DELETE") {
          deleted.push(url);

          return Response.json({ ...REQUEST, requestedBy: { id: "other", name: "Other" } });
        }

        return Response.json({
          ...REQUEST,
          requestedBy: { id: "other", name: "Other" },
          alsoAskedBy: [{ id: accountId, name: "Me" }],
        });
      },
    });

    expect((await ask(`/api/requests/media/${REQUEST.id}`, "DELETE")).status).toBe(204);
    expect(deleted).toEqual([
      `http://requests:8421/api/requests/${REQUEST.id}/askers/${encodeURIComponent(accountId)}`,
    ]);
  });

  it("leaves a followed title followed when the only person who asked for it cancels", async () => {
    const deleted: string[] = [];
    let owner = "";
    const { ask, accountId } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: (url, init) => {
        if (init.method === "DELETE") {
          deleted.push(url);

          return Response.json({ ...REQUEST, origin: "monitored", isFollowed: true });
        }

        return Response.json({
          ...REQUEST,
          requestedBy: { id: owner, name: "Me" },
          isFollowed: true,
        });
      },
    });

    owner = accountId;

    expect((await ask(`/api/requests/media/${REQUEST.id}`, "DELETE")).status).toBe(204);
    expect(deleted).toEqual([
      `http://requests:8421/api/requests/${REQUEST.id}/askers/${encodeURIComponent(accountId)}`,
    ]);
  });

  it("adds somebody who wants a request too, as whoever is signed in", async () => {
    const asked: Array<{ url: string; body: string | undefined }> = [];
    const { ask, accountId } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: (url, init) => {
        asked.push({ url, body: init.body });

        return Response.json(REQUEST);
      },
    });

    expect((await ask(`/api/requests/media/${REQUEST.id}/join`, "POST")).status).toBe(200);
    expect(asked.at(-1)?.url).toBe(`http://requests:8421/api/requests/${REQUEST.id}/askers`);
    expect(JSON.parse(asked.at(-1)?.body ?? "{}")).toMatchObject({ id: accountId });
  });

  it("refuses to add somebody to a request for music they may not ask for", async () => {
    const { ask } = await build({
      isOn: true,
      granted: ["requests.ask"],
      service: () =>
        Response.json({
          ...REQUEST,
          kind: "artist",
          tmdbId: null,
          musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
        }),
    });

    expect((await ask(`/api/requests/media/${REQUEST.id}/join`, "POST")).status).toBe(403);
  });

  it("says which app a request was handed to, to whoever manages requesting", async () => {
    const HANDED = {
      appId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      appName: "Radarr",
      appKind: "radarr",
      link: "http://radarr.local/movie/438631",
    };
    const service = () => Response.json(HANDED);
    const manager = await build({ isOn: true, granted: ["requests.manage"], service });
    const member = await build({ isOn: true, granted: ["requests.ask"], service });
    const path = `/api/requests/media/${REQUEST.id}/handed-to`;

    expect(await (await manager.ask(path)).json()).toEqual(HANDED);
    expect((await member.ask(path)).status).toBe(403);
  });

  it("lets whoever manages requesting settle a higher-quality ask, and nobody else", async () => {
    const asked: string[] = [];
    const service = (url: string, init: { method?: string; body?: string }) => {
      asked.push(`${init.method ?? "GET"} ${url} ${init.body ?? ""}`);

      return Response.json(REQUEST);
    };
    const manager = await build({ isOn: true, granted: ["requests.manage"], service });
    const member = await build({ isOn: true, granted: ["requests.ask"], service });
    const path = `/api/requests/media/${REQUEST.id}/profile-ask`;

    expect((await manager.ask(path, "POST", { choice: "switch" })).status).toBe(200);
    expect(asked.at(-1)).toBe(
      `POST http://requests:8421/api/requests/${REQUEST.id}/profile-ask {"choice":"switch"}`,
    );
    expect((await member.ask(path, "POST", { choice: "keep" })).status).toBe(403);
  });

  it("lets whoever manages requesting choose an audiobook’s narration, and nobody else", async () => {
    const asked: string[] = [];
    const service = (url: string, init: { method?: string; body?: string }) => {
      asked.push(`${init.method ?? "GET"} ${url} ${init.body ?? ""}`);

      return Response.json(REQUEST);
    };
    const manager = await build({ isOn: true, granted: ["requests.manage"], service });
    const member = await build({ isOn: true, granted: ["requests.ask"], service });
    const path = `/api/requests/media/${REQUEST.id}/narration`;

    expect((await manager.ask(path, "POST", { asins: ["A"] })).status).toBe(200);
    expect(asked.at(-1)).toBe(
      `POST http://requests:8421/api/requests/${REQUEST.id}/narration {"asins":["A"]}`,
    );
    expect((await manager.ask(path, "POST", { asins: [] })).status).toBe(400);
    expect((await member.ask(path, "POST", { asins: ["A"] })).status).toBe(403);
  });

  it("passes on why the service would not do something", async () => {
    const refusing = await build({
      isOn: true,
      isAdministrator: true,
      service: () =>
        new Response(JSON.stringify({ error: "The film is already downloading" }), { status: 400 }),
    });

    for (const [method, path, body] of [
      ["GET", "/api/requests/media", undefined],
      ["POST", `/api/requests/media/${REQUEST.id}/approve`, undefined],
      ["POST", `/api/requests/media/${REQUEST.id}/refuse`, { reason: "" }],
    ] as const) {
      expect((await refusing.ask(path, method, body)).status).toBe(400);
    }
  });

  describe("the quality a request is asked at", () => {
    const UHD = "3f2504e0-4f89-11d3-9a0c-0305e82c3301";
    const HD = "3f2504e0-4f89-11d3-9a0c-0305e82c3302";

    const asking = async (granted: readonly Permission[] = ["requests.ask"]) => {
      const built = await build({
        isOn: true,
        granted,
        service: aWillingKeeper,
        describeForRequest: () => Promise.resolve(DUNE),
        libraries: [FILMS, MUSIC],
      });

      sent.length = 0;

      return built;
    };

    const offered = async (ask: Awaited<ReturnType<typeof build>>["ask"], kind = "film") => {
      const response = await ask(`/api/requests/profiles?kind=${kind}`);

      expect(response.status).toBe(200);

      return ProfilesOnOfferSchema.parse(await response.json());
    };

    beforeEach(() => {
      PROFILES.length = 0;
    });

    it("offers the profiles that are nobody’s in particular", async () => {
      PROFILES.push(aProfile(HD, "HD"), aProfile(UHD, "4K"));

      const { ask } = await asking();

      expect(await offered(ask)).toEqual({
        choices: [
          { id: HD, name: "HD", kind: "video" },
          { id: UHD, name: "4K", kind: "video" },
        ],
        forcedId: null,
      });
    });

    it("offers only profiles of the kind asked about", async () => {
      PROFILES.push(aProfile(HD, "HD"), aProfile(UHD, "Lossless", { kind: "music" }));

      const { ask } = await asking(["requests.ask", "requests.askMusic"]);

      expect((await offered(ask, "artist")).choices).toEqual([
        { id: UHD, name: "Lossless", kind: "music" },
      ]);
    });

    it("keeps a profile locked to a role away from somebody who does not hold it", async () => {
      PROFILES.push(aProfile(HD, "HD"), aProfile(UHD, "4K", { roleIds: ["some-other-role"] }));

      const { ask } = await asking();

      expect((await offered(ask)).choices).toEqual([{ id: HD, name: "HD", kind: "video" }]);
    });

    it("offers a locked profile to somebody whose role is named on it", async () => {
      const { ask, roleId } = await asking();

      PROFILES.push(aProfile(UHD, "4K", { roleIds: [roleId ?? ""] }));

      expect((await offered(ask)).choices).toEqual([{ id: UHD, name: "4K", kind: "video" }]);
    });

    it("offers a locked profile to an account named on it", async () => {
      const { ask, accountId } = await asking();

      PROFILES.push(aProfile(UHD, "4K", { accountIds: [accountId] }));

      expect((await offered(ask)).choices).toEqual([{ id: UHD, name: "4K", kind: "video" }]);
    });

    it("offers only the default once one is set, and says it is forced", async () => {
      const { ask, accountId } = await asking();

      PROFILES.push(
        aProfile(HD, "HD", { isDefault: true }),
        aProfile(UHD, "4K", { accountIds: [accountId] }),
      );

      expect(await offered(ask)).toEqual({
        choices: [{ id: HD, name: "HD", kind: "video" }],
        forcedId: HD,
      });
    });

    it("asks at the quality chosen, where it is theirs to choose", async () => {
      PROFILES.push(aProfile(HD, "HD"));

      const { ask } = await asking();

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631, profileId: HD }))
          .status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: HD });
    });

    it("refuses a quality that is not theirs to ask for, without asking for anything", async () => {
      PROFILES.push(aProfile(HD, "HD"), aProfile(UHD, "4K", { roleIds: ["some-other-role"] }));

      const { ask } = await asking();
      const refused = await ask("/api/requests/media", "POST", {
        kind: "film",
        tmdbId: 438631,
        profileId: UHD,
      });

      expect(refused.status).toBe(403);
      expect(await refused.json()).toMatchObject({
        error: "That quality isn’t available to you.",
      });
      expect(sent.some(({ url }) => url.endsWith("/api/requests"))).toBe(false);
    });

    it("takes every request through the default, and refuses anybody asking past it", async () => {
      PROFILES.push(aProfile(HD, "HD", { isDefault: true }), aProfile(UHD, "4K"));

      const { ask } = await asking();

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: HD });

      const refused = await ask("/api/requests/media", "POST", {
        kind: "film",
        tmdbId: 438631,
        profileId: UHD,
      });

      expect(refused.status).toBe(403);
    });

    it("neither gates nor forces whoever manages requesting", async () => {
      PROFILES.push(
        aProfile(HD, "HD", { isDefault: true }),
        aProfile(UHD, "4K", { roleIds: ["some-other-role"] }),
      );

      const { ask } = await asking(["requests.manage", "requests.ask"]);

      expect(await offered(ask)).toEqual({
        choices: [
          { id: HD, name: "HD", kind: "video" },
          { id: UHD, name: "4K", kind: "video" },
        ],
        forcedId: null,
      });
      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631, profileId: UHD }))
          .status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: UHD });
    });

    it("offers a profile written for one library only where that library is asked about", async () => {
      const SHOWS = {
        ...FILMS,
        id: "2b7c9e1d-4f6a-4c8b-9d0e-1f2a3b4c5d6e",
        name: "Shows",
        kind: "shows" as const,
        path: "/media/Shows",
      };

      PROFILES.push(
        aProfile(HD, "Films only", { libraryIds: [FILMS.id] }),
        aProfile(UHD, "Shows only", { libraryIds: [SHOWS.id] }),
      );

      const built = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
        describeForRequest: () => Promise.resolve(DUNE),
        libraries: [FILMS, SHOWS],
      });

      expect((await offered(built.ask, "film")).choices.map((one) => one.name)).toEqual([
        "Films only",
      ]);
      expect((await offered(built.ask, "series")).choices.map((one) => one.name)).toEqual([
        "Shows only",
      ]);
    });

    it("offers a profile naming no library whatever is being asked for", async () => {
      PROFILES.push(aProfile(HD, "Anything"));

      const { ask } = await asking();

      expect((await offered(ask, "film")).choices.map((one) => one.name)).toEqual(["Anything"]);
      expect((await offered(ask, "series")).choices.map((one) => one.name)).toEqual(["Anything"]);
    });

    it("chooses one of theirs for a request naming no quality, never one kept to somebody else", async () => {
      PROFILES.push(aProfile(UHD, "4K", { roleIds: ["some-other-role"] }), aProfile(HD, "HD"));

      const { ask } = await asking();

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: HD });
    });

    it("gives a request naming no quality the profile marked for that, not the first listed", async () => {
      PROFILES.push(aProfile(UHD, "4K"), aProfile(HD, "HD", { isFallback: true }));

      const { ask } = await asking();

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: HD });
    });

    it("gives a request naming no quality the library’s own profile, where that one is theirs", async () => {
      PROFILES.push(aProfile(HD, "HD"), aProfile(UHD, "4K"));

      const { ask } = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
        describeForRequest: () => Promise.resolve(DUNE),
        libraries: [{ ...FILMS, requestProfileId: UHD }],
      });

      sent.length = 0;

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: UHD });
    });

    it("passes over the library’s own profile where it is kept to somebody else", async () => {
      PROFILES.push(aProfile(UHD, "4K", { roleIds: ["some-other-role"] }), aProfile(HD, "HD"));

      const { ask } = await build({
        isOn: true,
        granted: ["requests.ask"],
        service: aWillingKeeper,
        describeForRequest: () => Promise.resolve(DUNE),
        libraries: [{ ...FILMS, requestProfileId: UHD }],
      });

      sent.length = 0;

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: HD });
    });

    it("prefers theirs written for the library over theirs written for every library", async () => {
      PROFILES.push(aProfile(HD, "Anything"), aProfile(UHD, "Films", { libraryIds: [FILMS.id] }));

      const { ask } = await asking();

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: UHD });
    });

    it("refuses a request naming no quality where every quality is kept to somebody else", async () => {
      PROFILES.push(aProfile(UHD, "4K", { roleIds: ["some-other-role"] }));

      const { ask } = await asking();
      const refused = await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 });

      expect(refused.status).toBe(403);
      expect(await refused.json()).toMatchObject({
        error: "None of the qualities here are available to you, so this can’t be requested.",
      });
      expect(sent.some(({ url }) => url.endsWith("/api/requests"))).toBe(false);
    });

    it("names no quality where no profile fits, as on a server with none", async () => {
      const { ask } = await asking();

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: null });
    });

    it("leaves whoever manages requesting to the library’s own when they name no quality", async () => {
      PROFILES.push(aProfile(UHD, "4K", { roleIds: ["some-other-role"] }), aProfile(HD, "HD"));

      const { ask } = await asking(["requests.manage", "requests.ask"]);

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: null });
    });

    it("asks for music at the server’s default music quality, even for whoever manages requesting", async () => {
      const LOSSLESS = "00000000-0000-4000-8000-0000000000c1";

      PROFILES.push(
        aProfile(HD, "HD"),
        aProfile(UHD, "MP3 320", { kind: "music" }),
        aProfile(LOSSLESS, "Lossless", { kind: "music", isDefault: true }),
      );

      const { ask } = await build({
        isOn: true,
        granted: ["requests.manage", "requests.ask", "requests.askMusic"],
        service: aWillingKeeper,
        describeForRequest: () => Promise.resolve(DUNE),
        describeMusicForRequest: () =>
          Promise.resolve({ ...DUNE, title: "Isles", artist: "Bicep" }),
        libraries: [FILMS, MUSIC],
      });

      sent.length = 0;

      expect(
        (
          await ask("/api/requests/media", "POST", {
            kind: "album",
            musicBrainzId: "fa402a46-b4b1-40d6-8d3b-b051550eb687",
          })
        ).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: LOSSLESS });

      sent.length = 0;

      expect(
        (await ask("/api/requests/media", "POST", { kind: "film", tmdbId: 438631 })).status,
      ).toBe(201);
      expect(JSON.parse(bodySentTo("/api/requests"))).toMatchObject({ profileId: null });
    });

    it("refuses to say what is on offer to somebody who may not ask at all", async () => {
      const { ask } = await build({ isOn: true, granted: [], service: aWillingKeeper });

      expect((await ask("/api/requests/profiles?kind=film")).status).toBe(403);
    });
  });
});
