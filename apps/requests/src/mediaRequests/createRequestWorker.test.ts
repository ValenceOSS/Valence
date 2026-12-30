import { NOTHING_JUDGED } from "@ValenceRequests/downloads/NOTHING_JUDGED";
import type { Message } from "@ValenceI18n/MessageSchema";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { toMessage } from "@ValenceI18n/toMessage";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryEventStore } from "@ValenceRequests/events/createMemoryEventStore";
import { createMemoryRecordStore } from "@ValenceRequests/stores/createMemoryRecordStore";
import { aDownloadClient } from "@ValenceRequests/testing/aDownloadClient";
import { aMediaRequest } from "@ValenceRequests/testing/aMediaRequest";
import { aProfile } from "@ValenceRequests/testing/aProfile";
import { anIndexer } from "@ValenceRequests/testing/anIndexer";
import { aRelease } from "@ValenceRequests/testing/aRelease";
import { aRequestItem } from "@ValenceRequests/testing/aRequestItem";
import { aSentDownload } from "@ValenceRequests/testing/aSentDownload";
import { createMemoryRequestLogStore } from "./createMemoryRequestLogStore";
import { NotAllowedThere } from "@ValenceRequests/mediaRequests/NotAllowedThere";
import { createRequestWorker } from "./createRequestWorker";
import { createFilingBoard } from "@ValenceRequests/downloads/createFilingBoard";
import { placing } from "./placing";
import { GIVE_UP_DEFAULTS } from "@ValenceContracts/schemas/GiveUpRules";
import type { ClientGiveUpRules, GiveUpRules } from "@ValenceContracts/schemas/GiveUpRules";
import type { ProblemCode } from "@ValenceContracts/schemas/ProblemCode";
import type { NotSent } from "@ValenceRequests/downloads/NotSent";
import type {
  Indexer,
  IndexerSearchReport,
  Release,
  ReleaseSearch,
} from "@ValenceContracts/schemas/Indexer";
import type {
  FilingProgress,
  QueuedDownload,
  ReleaseSend,
} from "@ValenceContracts/schemas/DownloadQueue";
import type { QualityProfile } from "@ValenceContracts/schemas/QualityProfile";
import type { SentDownloadRecord } from "@ValenceRequests/downloads/SentDownloadRecord";
import type { BlockedReleaseRecord } from "@ValenceRequests/mediaRequests/BlockedReleaseRecord";
import type { MediaRequestRecord } from "@ValenceRequests/mediaRequests/MediaRequestRecord";
import type { RequestItemRecord } from "@ValenceRequests/mediaRequests/RequestItemRecord";
import type { fileAlbum } from "./fileAlbum";
import type { fileBook } from "./fileBook";
import type { fileDownload } from "./fileDownload";
import type { TorrentLayout } from "@ValenceRequests/downloads/TorrentLayout";

const AT = new Date("2026-09-19T00:00:00.000Z");

const WEB = "Dune.2021.1080p.WEB-DL.x264-GRP";

const BLURAY = "Dune.2021.1080p.BluRay.x264-GRP";

const SEVERANCE = aMediaRequest({
  kind: "series",
  tmdbId: 95396,
  title: "Severance",
  year: 2022,
  libraryId: "series",
  libraryPath: "/media/Series",
  runtimeMinutes: 55,
});

type HarnessOptions = {
  requests?: MediaRequestRecord[];
  items?: RequestItemRecord[];
  sent?: SentDownloadRecord[];
  blocked?: BlockedReleaseRecord[];
  found?: (search: ReleaseSearch) => Release[];
  profiles?: QualityProfile[];
  refuseSend?: Message;
  refuseSendCode?: ProblemCode;
  refuseSendIsTheRelease?: boolean;
  refusesOnly?: (release: ReleaseSend) => boolean;
  filed?: typeof fileDownload;
  filedMusic?: typeof fileAlbum;
  filedBooks?: typeof fileBook;
  measured?: number | null;
  parts?: { count: number; missing: number[] } | null;
  localPath?: string;
  remotePath?: string;
  rechecks?: boolean;
  layout?: TorrentLayout | null;
  reports?: IndexerSearchReport[];
  reportsInTurn?: IndexerSearchReport[][];
  rules?: GiveUpRules;
  ownRules?: ClientGiveUpRules;
  handOff?: { step: () => Promise<void> };
  answering?: Promise<void>;
  kept?: Indexer[];
};

/**
 * A worker over stores in memory, indexers that find what they are told, and a queue that takes
 * whatever it is sent.
 */
const aWorker = ({
  requests = [aMediaRequest()],
  items = [aRequestItem()],
  sent = [],
  blocked = [],
  found = () => [aRelease(WEB), aRelease(BLURAY)],
  profiles = [],
  refuseSend,
  refuseSendCode,
  refuseSendIsTheRelease,
  refusesOnly = () => true,
  filed = vi.fn<typeof fileDownload>(() =>
    Promise.resolve({ filed: new Map(), missing: [], refused: new Map() }),
  ),
  filedMusic = vi.fn<typeof fileAlbum>(() =>
    Promise.resolve({ filed: new Map(), missing: [], refused: new Map(), trackCounts: new Map() }),
  ),
  filedBooks = vi.fn<typeof fileBook>(() => Promise.resolve({ filed: new Map(), missing: [] })),
  measured = null,
  parts = null,
  localPath = "",
  remotePath = "/downloads",
  rechecks = true,
  layout = null,
  reports = [
    {
      indexerId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      indexerName: "Jackett",
      found: 2,
      tookMs: 10,
      problem: null,
      problemCode: null,
    },
  ],
  reportsInTurn,
  rules = GIVE_UP_DEFAULTS,
  ownRules = {},
  handOff,
  answering = Promise.resolve(),
  kept = [],
}: HarnessOptions = {}) => {
  const requestStore = createMemoryRecordStore(requests);
  const itemStore = createMemoryRecordStore(items);
  const blockedStore = createMemoryRecordStore(blocked);
  const downloads = createMemoryRecordStore(sent);
  const events = createMemoryEventStore(() => AT);
  const log = createMemoryRequestLogStore(() => AT);
  const searched: ReleaseSearch[] = [];
  const searchedAmong: Array<readonly string[] | undefined> = [];
  const searchedUrgently: boolean[] = [];
  let sends = 0;
  const send = vi.fn((release: ReleaseSend): Promise<QueuedDownload | NotSent> => {
    if (refuseSend !== undefined && refusesOnly(release)) {
      return Promise.resolve({
        refused: refuseSend,
        problemCode: refuseSendCode ?? null,
        isTheRelease: refuseSendIsTheRelease ?? false,
      });
    }

    sends += 1;

    const record = aSentDownload({
      id: `3f2504e0-4f89-41d3-9a0c-${sends.toString().padStart(12, "0")}`,
      title: release.title,
      state: "queued",
    });

    return downloads.insert(record).then(() => ({
      ...record,
      clientName: "qBittorrent",
      phase: null,
      sharerQueue: null,
      canPause: true,
      downloadBytesPerSecond: null,
      uploadBytesPerSecond: null,
      secondsLeft: null,
      seeds: null,
      peers: null,
      isForRequest: false,
      filing: null,
      filingProgress: null,
    }));
  });
  const remove = vi.fn(() => Promise.resolve(true));
  const recheck = vi.fn((_id: string) => Promise.resolve(rechecks));
  const layoutOf = vi.fn((_id: string) => Promise.resolve(layout));
  const scheduled: Array<{ run: () => void; afterMs: number }> = [];
  const printed: string[] = [];

  const board = createFilingBoard();
  const worker = createRequestWorker({
    requests: requestStore,
    items: itemStore,
    blocked: blockedStore,
    downloads,
    clients: {
      records: () =>
        Promise.resolve([aDownloadClient({ remotePath, localPath, giveUpRules: ownRules })]),
    },
    queue: { send, remove, recheck, layoutOf },
    indexers: {
      search: async (search, _profile, options) => {
        const asked = { ...search };

        searched.push(asked);
        searchedAmong.push(options?.among);
        searchedUrgently.push(options?.isUrgent === true);
        await answering;

        return {
          releases: found(asked),
          indexers: reportsInTurn?.shift() ?? reports,
          judgements: [],
          pickedId: null,
        };
      },
      list: () => Promise.resolve(kept),
    },
    profiles: { list: () => Promise.resolve(profiles) },
    events,
    log: log.store,
    print: (line) => {
      printed.push(line);
    },
    file: filed,
    fileMusic: filedMusic,
    fileBooks: filedBooks,
    measure: () => Promise.resolve(measured),
    readParts: () => Promise.resolve(parts),
    now: () => AT,
    giveUpRules: () => Promise.resolve(rules),
    ...(handOff === undefined ? {} : { handOff }),
    board,
    schedule: (run, afterMs) => {
      const entry = { run, afterMs };

      scheduled.push(entry);

      return () => {
        scheduled.splice(scheduled.indexOf(entry), 1);
      };
    },
  });

  return {
    worker,
    board,
    items: itemStore,
    blocked: blockedStore,
    downloads,
    events,
    searched,
    searchedAmong,
    searchedUrgently,
    send,
    remove,
    recheck,
    scheduled,
    filed,
    requests: requestStore,
    said: log.said,
    printed,
  };
};

/**
 * The one film or episode a harness holds, as it is now.
 */
const theItem = async (store: ReturnType<typeof aWorker>["items"]) => (await store.list())[0];

describe("createRequestWorker", () => {
  describe("releasing and searching", () => {
    it("searches for a film that is out, and sends the best release", async () => {
      const { worker, items, searched, send, events } = aWorker({
        profiles: [
          aProfile({
            qualities: ["bluray-1080p", "webdl-1080p", "bluray-720p", "webdl-720p"],
            libraryIds: ["films"],
          }),
        ],
        items: [aRequestItem({ state: "waiting" })],
      });

      await worker.tick();

      expect(searched).toEqual([{ query: "Dune 2021", mode: "movie", tmdbId: 438631 }]);
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ title: BLURAY, libraryKind: "movies" }),
      );
      expect(await theItem(items)).toMatchObject({
        state: "downloading",
        releaseTitle: BLURAY,
        lastSearchedAt: AT.toISOString(),
      });
      expect(await events.pending()).toMatchObject([
        { kind: "chosen", title: "Dune", releaseTitle: BLURAY, requestedById: "someone" },
      ]);
    });

    it("searches only the indexers its library uses, or those the request was given", async () => {
      const kept = [
        anIndexer({ id: "00000000-0000-4000-8000-000000000001", libraryIds: ["anime"] }),
        anIndexer({ id: "00000000-0000-4000-8000-000000000002" }),
      ];
      const byLibrary = aWorker({ kept, items: [aRequestItem({ state: "waiting" })] });

      await byLibrary.worker.tick();

      expect(byLibrary.searchedAmong[0]).toEqual(["00000000-0000-4000-8000-000000000002"]);
      expect(byLibrary.searchedUrgently[0]).toBe(false);

      const byHand = aWorker({
        kept,
        requests: [aMediaRequest({ indexerIds: ["00000000-0000-4000-8000-000000000001"] })],
        items: [aRequestItem({ state: "waiting" })],
      });

      await byHand.worker.tick();

      expect(byHand.searchedAmong[0]).toEqual(["00000000-0000-4000-8000-000000000001"]);
    });

    it("searches by a title no indexer reads as leaving words out", async () => {
      const { worker, searched } = aWorker({
        requests: [aMediaRequest({ title: "Re:ZERO -Starting Life in Another World-" })],
        items: [aRequestItem({ state: "waiting" })],
        found: () => [],
      });

      await worker.tick();

      expect(searched[0]?.query).toBe("Re:ZERO Starting Life in Another World 2021");
    });

    it("judges by the profile chosen for the request before the library’s own", async () => {
      const chosen = aProfile({
        id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        qualities: ["webdl-1080p", "bluray-1080p", "webdl-720p", "bluray-720p"],
      });
      const { worker, send } = aWorker({
        requests: [aMediaRequest({ profileId: chosen.id })],
        profiles: [
          aProfile({
            qualities: ["bluray-1080p", "webdl-1080p", "bluray-720p", "webdl-720p"],
            libraryIds: ["films"],
          }),
          chosen,
        ],
      });

      await worker.tick();

      expect(send).toHaveBeenCalledWith(expect.objectContaining({ title: WEB }));
    });

    it("holds a film that is not out yet, and episodes that have not aired", async () => {
      const { worker, items, searched } = aWorker({
        requests: [aMediaRequest(), SEVERANCE],
        items: [
          aRequestItem({ state: "waiting", airDate: "2027-01-01" }),
          aRequestItem({
            id: "episode",
            requestId: SEVERANCE.id,
            season: 3,
            episode: 1,
            state: "waiting",
            airDate: null,
          }),
        ],
      });

      await worker.tick();

      expect(searched).toEqual([]);
      expect((await items.list()).map((item) => item.state)).toEqual(["waiting", "waiting"]);
    });

    it("lets go of a film the catalogue knows no date for", async () => {
      const { worker, searched } = aWorker({
        items: [aRequestItem({ state: "waiting", airDate: null })],
      });

      await worker.tick();

      expect(searched).toHaveLength(1);
    });

    it("never searches by itself for a request whose release is picked by hand", async () => {
      const { worker, searched } = aWorker({
        requests: [aMediaRequest({ isPickedByHand: true })],
      });

      await worker.tick();
      await worker.searchMissing();
      await worker.pollFeeds();

      expect(searched).toEqual([]);
    });

    it("searches by itself for each format of a book, among the indexers’ books or audiobooks", async () => {
      const { worker, searched } = aWorker({
        requests: [
          aMediaRequest({
            kind: "book",
            tmdbId: null,
            openLibraryId: 21_277_329,
            title: "Project Hail Mary",
            artistName: "Andy Weir",
            libraryId: "books",
            libraryPath: "/media/Books",
            bookFormats: ["ebook", "audiobook"],
          }),
        ],
        items: [
          aRequestItem({ id: "e", state: "wanted", airDate: null, format: "ebook" }),
          aRequestItem({ id: "a", state: "wanted", airDate: null, format: "audiobook" }),
        ],
        found: () => [],
      });

      await worker.tick();

      expect(searched).toEqual([
        { query: "Project Hail Mary", mode: "book", categories: [7000, 7020] },
        { query: "Project Hail Mary", mode: "search", categories: [3030] },
      ]);
    });

    it("searches by its series for a book of a series nothing was found for by its own title", async () => {
      const { worker, searched } = aWorker({
        requests: [
          aMediaRequest({
            kind: "book",
            tmdbId: null,
            openLibraryId: 1,
            title: "The Second Step",
            artistName: "An Author",
            libraryId: "books",
            libraryPath: "/media/Books",
            bookFormats: ["audiobook"],
            seriesRequestId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
            narrations: [
              {
                asin: "B000000001",
                narrators: ["A Narrator"],
                runtimeMinutes: 1070,
                series: "A Long Road",
              },
            ],
          }),
        ],
        items: [aRequestItem({ id: "a", state: "wanted", airDate: null, format: "audiobook" })],
        found: () => [],
      });

      await worker.tick();

      expect(searched).toEqual([
        { query: "The Second Step", mode: "search", categories: [3030] },
        { query: "A Long Road", mode: "search", categories: [3030] },
      ]);
    });

    it("holds an audiobook while its narration is asked for, and fetches the ebook meanwhile", async () => {
      const { worker, items } = aWorker({
        requests: [
          aMediaRequest({
            kind: "book",
            tmdbId: null,
            openLibraryId: 1,
            title: "A Book",
            libraryId: "books",
            libraryPath: "/media/Books",
            bookFormats: ["ebook", "audiobook"],
            narrations: [
              { asin: "A", narrators: ["Ann Reader"], runtimeMinutes: 600, series: null },
              { asin: "B", narrators: ["Bob Voice"], runtimeMinutes: 610, series: null },
            ],
          }),
        ],
        items: [
          aRequestItem({ id: "e", state: "waiting", airDate: null, format: "ebook" }),
          aRequestItem({ id: "a", state: "waiting", airDate: null, format: "audiobook" }),
        ],
        found: () => [],
      });

      await worker.tick();

      expect((await items.find("e"))?.state).not.toBe("waiting");
      expect((await items.find("a"))?.state).toBe("waiting");
    });

    it("refuses an abridged audiobook before filing it, blocking it with both lengths", async () => {
      const filedBooks = vi.fn<typeof fileBook>(() =>
        Promise.resolve({ filed: new Map(), missing: [] }),
      );
      const { worker, items, blocked } = aWorker({
        requests: [
          aMediaRequest({
            kind: "book",
            tmdbId: null,
            openLibraryId: 1,
            title: "A Book",
            libraryId: "books",
            libraryPath: "/media/Books",
            bookFormats: ["audiobook"],
            narrations: [
              { asin: "A", narrators: ["Ann Reader"], runtimeMinutes: 732, series: null },
            ],
            narrationsWanted: ["A"],
          }),
        ],
        items: [
          aRequestItem({
            state: "downloading",
            airDate: null,
            format: "audiobook",
            narration: "A",
            downloadId: aSentDownload().id,
          }),
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/A Book" })],
        filedBooks,
        measured: 230,
      });

      await worker.tick();

      expect(filedBooks).not.toHaveBeenCalled();
      expect((await blocked.list()).map((one) => one.reason.message)).toEqual([
        "It’s abridged: 3 h 50 min against 12 h 12 min.",
      ]);
      expect((await theItem(items))?.state).toBe("wanted");
    });

    it("refuses an audiobook missing parts before filing it, and says which", async () => {
      const filedBooks = vi.fn<typeof fileBook>(() =>
        Promise.resolve({ filed: new Map(), missing: [] }),
      );
      const { worker, items, blocked } = aWorker({
        requests: [
          aMediaRequest({
            kind: "book",
            tmdbId: null,
            openLibraryId: 1,
            title: "A Book",
            libraryId: "books",
            libraryPath: "/media/Books",
            bookFormats: ["audiobook"],
          }),
        ],
        items: [
          aRequestItem({
            state: "downloading",
            airDate: null,
            format: "audiobook",
            downloadId: aSentDownload().id,
          }),
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/A Book" })],
        filedBooks,
        parts: { count: 8, missing: [3, 7] },
      });

      await worker.tick();

      expect(filedBooks).not.toHaveBeenCalled();
      expect((await blocked.list()).map((one) => one.reason.message)).toEqual([
        "It’s missing 2 parts: 3, 7",
      ]);
      expect((await theItem(items))?.state).toBe("wanted");
    });

    it("files an audiobook in parts, counting them", async () => {
      const filedBooks = vi.fn<typeof fileBook>((_request, filing) =>
        Promise.resolve({
          filed: new Map(filing.map((item) => [item.id, "/media/Books/An Author/A Book"])),
          missing: [],
        }),
      );
      const { worker, items } = aWorker({
        requests: [
          aMediaRequest({
            kind: "book",
            tmdbId: null,
            openLibraryId: 1,
            title: "A Book",
            libraryId: "books",
            libraryPath: "/media/Books",
            bookFormats: ["audiobook"],
          }),
        ],
        items: [
          aRequestItem({
            state: "downloading",
            airDate: null,
            format: "audiobook",
            downloadId: aSentDownload().id,
          }),
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/A Book" })],
        filedBooks,
        parts: { count: 8, missing: [] },
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "filed",
        trackCount: 8,
        filedTrackCount: 8,
      });
    });

    it("files the other books of a series a pack fetched for one of them held", async () => {
      const first = aMediaRequest({
        kind: "book",
        tmdbId: null,
        openLibraryId: 1,
        title: "The First Step",
        artistName: "An Author",
        libraryId: "books",
        libraryPath: "/media/Books",
        bookFormats: ["audiobook"],
        seriesRequestId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      });
      const second = aMediaRequest({
        ...first,
        id: "6ba7b811-9dad-11d1-80b4-00c04fd430c8",
        openLibraryId: 2,
        title: "The Second Step",
      });
      const filedBooks = vi.fn<typeof fileBook>((_request, filing) =>
        Promise.resolve({
          filed: new Map(filing.map((item) => [item.id, "/media/Books/An Author/The First Step"])),
          missing: [],
          books: [
            {
              title: "The First Step",
              folder: "/media/Books/An Author/The First Step/1 - The First Step",
              formats: ["audiobook"],
              parts: { count: 1, missing: [] },
            },
            {
              title: "The Second Step",
              folder: "/media/Books/An Author/The First Step/2 - The Second Step",
              formats: ["audiobook"],
              parts: { count: 3, missing: [] },
            },
          ],
        }),
      );
      const { worker, items } = aWorker({
        requests: [first, second],
        items: [
          aRequestItem({
            state: "downloading",
            airDate: null,
            format: "audiobook",
            downloadId: aSentDownload().id,
          }),
          aRequestItem({
            id: "2c6a7e2b-3d4f-4a5b-9c8d-7e6f5a4b3c2d",
            requestId: second.id,
            state: "wanted",
            airDate: null,
            format: "audiobook",
            title: "The Second Step",
          }),
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/A Long Road" })],
        filedBooks,
      });

      await worker.tick();

      expect((await items.list()).find((item) => item.requestId === second.id)).toMatchObject({
        state: "filed",
        filePath: "/media/Books/An Author/The First Step/2 - The Second Step",
        trackCount: 3,
        filedTrackCount: 3,
      });
    });

    it("leaves a book of the pack missing parts wanted, rather than filed", async () => {
      const first = aMediaRequest({
        kind: "book",
        tmdbId: null,
        openLibraryId: 1,
        title: "The First Step",
        artistName: "An Author",
        libraryId: "books",
        libraryPath: "/media/Books",
        bookFormats: ["audiobook"],
        seriesRequestId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      });
      const second = aMediaRequest({
        ...first,
        id: "6ba7b811-9dad-11d1-80b4-00c04fd430c8",
        openLibraryId: 2,
        title: "The Second Step",
      });
      const filedBooks = vi.fn<typeof fileBook>((_request, filing) =>
        Promise.resolve({
          filed: new Map(filing.map((item) => [item.id, "/media/Books/An Author/The First Step"])),
          missing: [],
          books: [
            {
              title: "The First Step",
              folder: "/media/Books/An Author/The First Step/1 - The First Step",
              formats: ["audiobook"],
              parts: { count: 1, missing: [] },
            },
            {
              title: "The Second Step",
              folder: "/media/Books/An Author/The First Step/2 - The Second Step",
              formats: ["audiobook"],
              parts: { count: 3, missing: [2] },
            },
          ],
        }),
      );
      const { worker, items } = aWorker({
        requests: [first, second],
        items: [
          aRequestItem({
            state: "downloading",
            airDate: null,
            format: "audiobook",
            downloadId: aSentDownload().id,
          }),
          aRequestItem({
            id: "2c6a7e2b-3d4f-4a5b-9c8d-7e6f5a4b3c2d",
            requestId: second.id,
            state: "wanted",
            airDate: null,
            format: "audiobook",
            title: "The Second Step",
          }),
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/A Long Road" })],
        filedBooks,
      });

      await worker.tick();

      expect((await items.list()).find((item) => item.requestId === second.id)).toMatchObject({
        state: "wanted",
      });
    });

    it("judges a book by its format alone, whatever words a video profile asks for", async () => {
      const { worker, send } = aWorker({
        requests: [
          aMediaRequest({
            kind: "book",
            tmdbId: null,
            year: null,
            openLibraryId: 21_277_329,
            title: "Project Hail Mary",
            artistName: "Andy Weir",
            libraryId: "books",
            libraryPath: "/media/Books",
            bookFormats: ["ebook"],
          }),
        ],
        items: [aRequestItem({ state: "wanted", airDate: null, format: "ebook" })],
        profiles: [aProfile({ requiredWords: ["2160p"], libraryIds: ["books"] })],
        found: () => [
          aRelease("Andy Weir - Project Hail Mary (2021) [EPUB]", { categories: [7020] }),
        ],
      });

      await worker.tick();

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Andy Weir - Project Hail Mary (2021) [EPUB]" }),
      );
    });

    it("fetches each version of a film by its own profile", async () => {
      const uhd = aProfile({
        id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        name: "UHD",
        qualities: ["bluray-2160p", "webdl-2160p"],
      });
      const uhdRelease = "Dune.2021.2160p.BluRay.x265-GRP";
      const { worker, send } = aWorker({
        requests: [aMediaRequest({ versions: [uhd.id] })],
        items: [
          aRequestItem({ id: "main", state: "wanted" }),
          aRequestItem({ id: "uhd", state: "wanted", versionProfileId: uhd.id }),
        ],
        profiles: [
          aProfile({ qualities: ["bluray-1080p", "webdl-1080p"], libraryIds: ["films"] }),
          uhd,
        ],
        found: () => [aRelease(WEB), aRelease(BLURAY), aRelease(uhdRelease)],
      });

      await worker.tick();

      expect(send.mock.calls.map(([release]) => release.title).toSorted()).toEqual(
        [BLURAY, uhdRelease].toSorted(),
      );
    });

    it("keeps a film picked by hand beside the one here, under the next profile that takes it", async () => {
      const uhd = aProfile({
        id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        name: "UHD",
        qualities: ["bluray-2160p", "webdl-2160p"],
        position: 1,
      });
      const uhdRelease = "Dune.2021.2160p.BluRay.x265-GRP";
      const { worker, send, requests, items } = aWorker({
        items: [
          aRequestItem({
            id: "main",
            state: "available",
            filePath: "/media/Films/Dune (2021)/Dune (2021).mkv",
            filedTitle: BLURAY,
          }),
        ],
        profiles: [
          aProfile({ qualities: ["bluray-1080p", "webdl-1080p"], libraryIds: ["films"] }),
          uhd,
        ],
      });

      const picked = await worker.pick(aMediaRequest().id, aRelease(uhdRelease), true);

      expect(picked).not.toHaveProperty("refused");
      expect((await requests.find(aMediaRequest().id))?.versions).toEqual([uhd.id]);
      expect((await items.list()).map((item) => item.versionProfileId ?? null)).toEqual([
        null,
        uhd.id,
      ]);
      expect(send).toHaveBeenCalledWith(expect.objectContaining({ title: uhdRelease }));
      expect(
        await worker.pick(aMediaRequest().id, aRelease("Dune.2021.720p.HDTV.x264-GRP"), true),
      ).toMatchObject({
        refused: {
          message:
            "No other quality profile takes that release, so it can’t be kept as a second version.",
        },
      });
    });

    it("leaves a request waiting on approval alone", async () => {
      const { worker, searched } = aWorker({
        requests: [aMediaRequest({ approval: "awaiting" })],
      });

      await worker.tick();

      expect(searched).toEqual([]);
    });

    it("keeps a film wanted when nothing acceptable is found, and searches again later", async () => {
      const { worker, items, searched } = aWorker({ found: () => [] });

      await worker.tick();
      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "wanted",
        problem: "Nothing acceptable has been found yet",
        problemCode: null,
        lastSearchedAt: AT.toISOString(),
      });
      expect(searched).toHaveLength(1);

      expect(await worker.searchMissing()).toEqual({ searched: 1, startedAt: AT.toISOString() });
      expect(searched).toHaveLength(2);
    });

    it("searches by another title where the first finds nothing", async () => {
      const { worker, searched, send } = aWorker({
        requests: [aMediaRequest({ aliases: ["Dune Part One"] })],
        found: (search) =>
          search.query === "Dune Part One"
            ? [aRelease("Dune.Part.One.2021.1080p.WEB-DL.x264-GRP")]
            : [],
      });

      await worker.tick();

      expect(searched.map((search) => search.query)).toEqual(["Dune 2021", "Dune Part One"]);
      expect(send).toHaveBeenCalledTimes(1);
    });

    it("asks for an aired season whole, then each episode where no pack is found", async () => {
      const episodes = [1, 2].map((episode) =>
        aRequestItem({
          id: `e${episode.toString()}`,
          requestId: SEVERANCE.id,
          season: 1,
          episode,
          title: `Episode ${episode.toString()}`,
          airDate: "2022-02-18",
        }),
      );
      const { worker, searched, items } = aWorker({
        requests: [SEVERANCE],
        items: episodes,
        found: (search) =>
          search.episode === 1 ? [aRelease("Severance.S01E01.1080p.WEB-DL.x264-GRP")] : [],
      });

      await worker.tick();

      expect(searched.map(({ season, episode }) => [season, episode])).toEqual([
        [1, undefined],
        [1, 1],
        [1, 2],
      ]);
      expect((await items.list()).map((item) => item.state)).toEqual(["downloading", "wanted"]);
    });

    it("asks for each season before any episode where nothing answers for the whole run", async () => {
      const episodes = [1, 2].flatMap((season) =>
        [1, 2].map((episode) =>
          aRequestItem({
            id: `s${season.toString()}e${episode.toString()}`,
            requestId: SEVERANCE.id,
            season,
            episode,
            title: `Episode ${episode.toString()}`,
            airDate: "2022-02-18",
          }),
        ),
      );
      const { worker, searched } = aWorker({
        requests: [SEVERANCE],
        items: episodes,
        found: () => [],
      });

      await worker.tick();

      expect(searched.map(({ season, episode }) => [season, episode])).toEqual([
        [undefined, undefined],
        [1, undefined],
        [1, 1],
        [1, 2],
        [2, undefined],
        [2, 1],
        [2, 2],
      ]);
    });

    it("fetches a whole season pack for every episode it holds", async () => {
      const episodes = [1, 2].map((episode) =>
        aRequestItem({
          id: `e${episode.toString()}`,
          requestId: SEVERANCE.id,
          season: 1,
          episode,
          airDate: "2022-02-18",
        }),
      );
      const { worker, items, send } = aWorker({
        requests: [SEVERANCE],
        items: episodes,
        found: () => [aRelease("Severance.S01.1080p.WEB-DL.x264-GRP")],
      });

      await worker.tick();

      expect(send).toHaveBeenCalledWith(expect.objectContaining({ libraryKind: "shows" }));
      expect((await items.list()).map((item) => item.downloadId)).toEqual([
        "3f2504e0-4f89-41d3-9a0c-000000000001",
        "3f2504e0-4f89-41d3-9a0c-000000000001",
      ]);
    });

    it("fetches the one episode wanted from a season pack, where it is not found alone", async () => {
      const episodes = [1, 2].map((episode) =>
        aRequestItem({
          id: `e${episode.toString()}`,
          requestId: SEVERANCE.id,
          season: 1,
          episode,
          airDate: "2022-02-18",
          state: episode === 1 ? "available" : "wanted",
        }),
      );
      const { worker, searched, items } = aWorker({
        requests: [SEVERANCE],
        items: episodes,
        found: (search) =>
          search.episode === undefined ? [aRelease("Severance.S01.1080p.WEB-DL.x264-GRP")] : [],
      });

      await worker.tick();

      expect(searched.map(({ season, episode }) => [season, episode])).toEqual([
        [1, 2],
        [1, undefined],
      ]);
      expect(await items.find("e2")).toMatchObject({ state: "downloading" });
      expect(await items.find("e1")).toMatchObject({ state: "available", downloadId: null });
    });

    it("searches for the rest of a season one by one where what a season search sends holds only some of it", async () => {
      const show = aMediaRequest({
        kind: "series",
        tmdbId: 1,
        title: "Example Show",
        year: 2025,
        libraryId: "series",
        libraryPath: "/media/Series",
      });
      const episodes = [1, 2].map((episode) =>
        aRequestItem({
          id: `e${episode.toString()}`,
          season: 1,
          episode,
          title: `Episode ${episode.toString()}`,
          airDate: "2025-02-18",
        }),
      );
      const { worker, searched, items } = aWorker({
        requests: [show],
        items: episodes,
        found: (search) =>
          search.episode === 2 ? [] : [aRelease("Example.Show.S01E01.1080p.WEB-DL.x264-GRP")],
      });

      await worker.tick();

      expect(searched.map(({ season, episode }) => [season, episode])).toEqual([
        [1, undefined],
        [1, 2],
      ]);
      expect(await items.find("e2")).toMatchObject({
        state: "wanted",
        problem: "Nothing acceptable has been found yet",
      });
    });

    it("remembers which request it sent a download for", async () => {
      const { worker, downloads } = aWorker();

      await worker.tick();

      expect((await downloads.list()).map((download) => download.requestId)).toEqual([
        aMediaRequest().id,
      ]);
    });

    it("logs which client a release was sent to", async () => {
      const { worker, printed } = aWorker();

      await worker.tick();

      expect(printed).toContainEqual(
        expect.stringMatching(/^Dune: sent Dune\.2021\..* to qBittorrent\.$/),
      );
    });

    it("keeps a film wanted, saying why, when the client will not take it", async () => {
      const { worker, items } = aWorker({
        refuseSend: verbatimMessage("No torrent client is set up"),
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "wanted",
        problem: "No torrent client is set up",
        problemCode: null,
      });
    });

    it("keeps the kind of problem it was when the client will not take it", async () => {
      const { worker, items } = aWorker({
        refuseSend: verbatimMessage("Couldn’t connect to qBittorrent"),
        refuseSendCode: "DownloadClientUnreachable",
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "wanted",
        problem: "Couldn’t connect to qBittorrent",
        problemCode: "DownloadClientUnreachable",
      });
    });

    it("sends the best release from another indexer when one release’s file can’t be fetched", async () => {
      const failing = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
      const { worker, send, items } = aWorker({
        found: () => [
          aRelease(WEB, { seeders: 50 }),
          aRelease(BLURAY, { seeders: 40 }),
          aRelease("Dune.2021.1080p.WEB-DL.x264-OTHER", {
            seeders: 1,
            indexerId: "9b2f1a3e-5c6d-4e7f-8a9b-0c1d2e3f4a5b",
            indexerName: "Prowlarr",
          }),
        ],
        refuseSend: verbatimMessage("Couldn’t connect to the indexer"),
        refuseSendIsTheRelease: true,
        refusesOnly: (release) => release.indexerId === failing,
      });

      await worker.tick();

      expect(send.mock.calls.map(([release]) => release.indexerId)).toEqual([
        failing,
        "9b2f1a3e-5c6d-4e7f-8a9b-0c1d2e3f4a5b",
      ]);
      expect(await theItem(items)).toMatchObject({
        state: "downloading",
        releaseTitle: "Dune.2021.1080p.WEB-DL.x264-OTHER",
      });
    });

    it("tries the next release from the same source when whoever shares one can’t be reached, leaving that one for now", async () => {
      const { worker, send, items, blocked } = aWorker({
        found: () => [
          aRelease("Dune.2021.1080p.WEB-DL.x264-AWAY", { seeders: 50 }),
          aRelease("Dune.2021.1080p.WEB-DL.x264-GONE", { seeders: 40 }),
          aRelease("Dune.2021.1080p.WEB-DL.x264-HERE", { seeders: 30 }),
        ],
        refuseSend: toMessage("requests.downloads.pluginAdapter.clientCouldNotReachWhoeverShares", {
          client: "Soulseek",
        }),
        refuseSendIsTheRelease: true,
        refusesOnly: (release) => !release.title.endsWith("HERE"),
      });

      await worker.tick();

      expect(send).toHaveBeenCalledTimes(3);
      expect(await theItem(items)).toMatchObject({
        state: "downloading",
        releaseTitle: "Dune.2021.1080p.WEB-DL.x264-HERE",
      });
      expect((await blocked.list()).map((block) => block.title).toSorted()).toEqual([
        "Dune.2021.1080p.WEB-DL.x264-AWAY",
        "Dune.2021.1080p.WEB-DL.x264-GONE",
      ]);
    });

    it("searches on for a song after one release’s send fails, and sends its album", async () => {
      const { worker, send, items } = aWorker({
        requests: [
          aMediaRequest({
            kind: "song",
            title: "Revolution 909",
            artistName: "Daft Punk",
            song: {
              recordingId: "0a6e234d-0c9d-41e0-bce7-5c0ca09befbd",
              albumMusicBrainzId: "00054665-89fa-33d5-a8f0-1728ea8c32c3",
              album: "Homework",
              place: 3,
              disc: null,
            },
          }),
        ],
        items: [aRequestItem({ title: "Revolution 909", state: "wanted" })],
        found: (search) =>
          search.track === undefined
            ? search.album === "Homework"
              ? [aRelease("Daft Punk - Homework (1997) [FLAC]", { seeders: 20 })]
              : []
            : [aRelease("Daft Punk - Revolution 909 (1997) [FLAC]", { seeders: 30 })],
        refuseSend: verbatimMessage("The client says it failed."),
        refuseSendIsTheRelease: true,
        refusesOnly: (release) => release.title.includes("Revolution"),
      });

      await worker.tick();

      expect(send.mock.calls.map(([release]) => release.title)).toEqual([
        "Daft Punk - Revolution 909 (1997) [FLAC]",
        "Daft Punk - Homework (1997) [FLAC]",
      ]);
      expect(await theItem(items)).toMatchObject({
        state: "downloading",
        releaseTitle: "Daft Punk - Homework (1997) [FLAC]",
      });
    });

    it("keeps why a send failed when nothing else is found for it", async () => {
      const { worker, items } = aWorker({
        found: () => [aRelease("Dune.2021.1080p.WEB-DL.x264-GONE", { seeders: 50 })],
        refuseSend: verbatimMessage("The client is not set up."),
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "wanted",
        problem: { message: "The client is not set up." },
      });
    });

    it("tries five releases at most in one search when nobody sharing them can be reached", async () => {
      const { worker, send, items, blocked } = aWorker({
        found: () =>
          ["A", "B", "C", "D", "E", "F", "G"].map((group, place) =>
            aRelease(`Dune.2021.1080p.WEB-DL.x264-${group}`, { seeders: 70 - place }),
          ),
        refuseSend: toMessage("requests.downloads.pluginAdapter.clientCouldNotReachWhoeverShares", {
          client: "Soulseek",
        }),
        refuseSendIsTheRelease: true,
      });

      await worker.tick();

      expect(send).toHaveBeenCalledTimes(5);
      expect(await blocked.list()).toHaveLength(5);
      expect(await theItem(items)).toMatchObject({ state: "wanted" });
    });

    it("tries no other release when the download client is what refused", async () => {
      const { worker, send, items } = aWorker({
        found: () => [
          aRelease(WEB),
          aRelease("Dune.2021.1080p.WEB-DL.x264-OTHER", {
            indexerId: "9b2f1a3e-5c6d-4e7f-8a9b-0c1d2e3f4a5b",
          }),
        ],
        refuseSend: verbatimMessage("Couldn’t connect to qBittorrent"),
        refuseSendCode: "DownloadClientUnreachable",
      });

      await worker.tick();

      expect(send).toHaveBeenCalledTimes(1);
      expect(await theItem(items)).toMatchObject({
        state: "wanted",
        problem: "Couldn’t connect to qBittorrent",
      });
    });

    it("keeps a film wanted where the release has nothing to fetch it by", async () => {
      const { worker, send } = aWorker({
        found: () => [aRelease(WEB, { magnetUrl: null, downloadUrl: null })],
      });

      await worker.tick();

      expect(send).not.toHaveBeenCalled();
    });
  });

  describe("following downloads", () => {
    it("files a finished download, from where the client put it, as this service sees it", async () => {
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({
          filed: new Map([[aRequestItem().id, "/media/Films/Dune (2021)/Dune (2021).mkv"]]),
          missing: [],
          refused: new Map(),
        }),
      );
      const { worker, items, events, downloads } = aWorker({
        items: [
          aRequestItem({
            state: "downloading",
            downloadId: aSentDownload().id,
            releaseTitle: BLURAY,
            score: 2200,
          }),
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/valence-films/Dune" })],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      expect(filed).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Dune" }),
        [expect.objectContaining({ state: "filing" })],
        "/srv/downloads/valence-films/Dune",
        true,
        expect.any(Function),
        expect.any(Function),
      );
      expect(await theItem(items)).toMatchObject({
        state: "filed",
        filePath: "/media/Films/Dune (2021)/Dune (2021).mkv",
        filedTitle: BLURAY,
        filedScore: 2200,
      });
      expect(await events.pending()).toMatchObject([
        {
          kind: "filed",
          requestKind: "film",
          tmdbId: 438631,
          libraryId: "films",
          folder: "/media/Films/Dune (2021)",
        },
      ]);
      expect((await downloads.find(aSentDownload().id))?.filedInto).toBe(
        "/media/Films/Dune (2021)",
      );
    });

    it("waits while a download is under way", async () => {
      const { worker, items } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [aSentDownload()],
      });

      await worker.tick();

      expect((await theItem(items))?.state).toBe("downloading");
    });

    it("blocklists a failed release and fetches the next best at once", async () => {
      const { worker, items, blocked, remove, send } = aWorker({
        items: [
          aRequestItem({
            state: "downloading",
            downloadId: aSentDownload().id,
            releaseTitle: BLURAY,
          }),
        ],
        sent: [
          aSentDownload({
            title: BLURAY,
            state: "failed",
            problem: verbatimMessage("The tracker is gone"),
            problemCode: null,
          }),
        ],
        found: () => [aRelease(BLURAY), aRelease(WEB)],
      });

      await worker.tick();

      expect(await blocked.list()).toMatchObject([
        { title: BLURAY, reason: "The tracker is gone" },
      ]);
      expect(remove).toHaveBeenCalledWith(aSentDownload().id, true);
      expect(send).toHaveBeenCalledWith(expect.objectContaining({ title: WEB }));
      expect((await theItem(items))?.releaseTitle).toBe(WEB);
    });

    it("gives up on a download that has stalled for hours", async () => {
      const { worker, blocked } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "stalled", updatedAt: "2026-09-18T12:00:00.000Z" })],
      });

      await worker.tick();

      expect((await blocked.list())[0]?.reason).toEqual("It stalled with no seeders");
    });

    it("leaves a stalled download alone once that rule is turned off", async () => {
      const { worker, blocked, remove } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "stalled", updatedAt: "2026-09-18T12:00:00.000Z" })],
        rules: { ...GIVE_UP_DEFAULTS, stalledMinutes: null },
      });

      await worker.tick();

      expect(await blocked.list()).toEqual([]);
      expect(remove).not.toHaveBeenCalled();
    });

    it("goes by what the download’s client says for itself over the default", async () => {
      const left = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "stalled", updatedAt: "2026-09-18T12:00:00.000Z" })],
        ownRules: { stalledMinutes: null },
      });

      await left.worker.tick();

      expect(await left.blocked.list()).toEqual([]);

      const given = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "stalled", updatedAt: "2026-09-18T12:00:00.000Z" })],
        rules: { ...GIVE_UP_DEFAULTS, stalledMinutes: null },
        ownRules: { stalledMinutes: 1 },
      });

      await given.worker.tick();

      expect((await given.blocked.list())[0]?.reason).toEqual("It stalled with no seeders");
    });

    it("waits as long as it was told for a torrent to learn what it holds", async () => {
      const { worker, blocked } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [
          aSentDownload({
            state: "metadata",
            sizeBytes: 0,
            doneBytes: 0,
            progress: 0,
            sentAt: "2026-09-18T22:50:00.000Z",
          }),
        ],
        rules: { ...GIVE_UP_DEFAULTS, metadataMinutes: 180 },
      });

      await worker.tick();

      expect(await blocked.list()).toEqual([]);
    });

    it("gives up on a torrent that never learned what it holds", async () => {
      const { worker, blocked } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [
          aSentDownload({
            sizeBytes: null,
            doneBytes: null,
            progress: 0,
            sentAt: "2026-09-18T22:50:00.000Z",
          }),
        ],
      });

      await worker.tick();

      expect((await blocked.list())[0]?.reason).toEqual(
        "It never received its file list, so it never started",
      );
    });

    it("gives up on a download too slow ever to arrive, and says how slow", async () => {
      const { worker, blocked, remove } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [
          aSentDownload({
            sizeBytes: 1_000_000_000,
            doneBytes: 1_000_000,
            progress: 0.001,
            sentAt: "2026-09-18T23:00:00.000Z",
            startedAt: "2026-09-18T23:00:00.000Z",
          }),
        ],
      });

      await worker.tick();

      expect((await blocked.list())[0]?.reason).toEqual(
        "At the current speed it would take another 42 days",
      );
      expect(remove).toHaveBeenCalledWith(aSentDownload().id, true);
    });

    it("leaves a download alone that has nearly arrived, however slow it has become", async () => {
      const { worker, blocked } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [
          aSentDownload({
            sizeBytes: 1_000_000_000,
            doneBytes: 999_000_000,
            progress: 0.999,
            sentAt: "2026-09-18T14:00:00.000Z",
            startedAt: "2026-09-18T14:00:00.000Z",
          }),
        ],
      });

      await worker.tick();

      expect(await blocked.list()).toEqual([]);
    });

    it("wants a film again whose download was taken out", async () => {
      const { worker, items, send } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
      });

      await worker.tick();

      expect(send).toHaveBeenCalled();
      expect((await theItem(items))?.state).toBe("downloading");
    });

    it("tries filing again, then gives up and says so", async () => {
      const { worker, items, events } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done" })],
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "filing",
        attempts: 1,
        problem: "qBittorrent hasn’t reported where it saved the download",
        problemCode: null,
      });

      for (let attempt = 0; attempt < 4; attempt += 1) {
        await worker.tick();
      }

      expect((await theItem(items))?.state).toBe("failed");
      expect(await events.pending()).toMatchObject([
        {
          kind: "stuck",
          problem: "qBittorrent hasn’t reported where it saved the download",
        },
      ]);
    });

    it("says why filing failed, on the request and on the download", async () => {
      const { worker, items, downloads } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed: () => Promise.reject(new Error("EACCES: permission denied")),
      });

      await worker.tick();

      expect((await theItem(items))?.problem).toEqual(
        "Couldn’t import it: EACCES: permission denied",
      );
      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        filingProblem: "Couldn’t import it: EACCES: permission denied",
        filedInto: null,
      });
    });

    it("files a download from a client on Windows, and clears what the download said went wrong", async () => {
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({
          filed: new Map([[aRequestItem().id, "/media/Films/Dune (2021)/Dune (2021).mkv"]]),
          missing: [],
          refused: new Map(),
        }),
      );
      const { worker, downloads } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [
          aSentDownload({
            state: "done",
            contentPath: "C:\\Users\\sean\\Downloads\\valence-films\\Dune",
            filingProblem: toMessage("requests.mediaRequests.couldNotBeFiled", {
              reason: verbatimMessage("ENOENT"),
            }),
            filingProblemCode: "CannotSeeDownload",
          }),
        ],
        filed,
        remotePath: "C:\\Users\\sean\\Downloads",
        localPath: "/srv/downloads",
      });

      await worker.tick();

      expect(filed).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        "/srv/downloads/valence-films/Dune",
        true,
        expect.any(Function),
        expect.any(Function),
      );
      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        filingProblem: null,
        filingProblemCode: null,
      });
    });

    it("blocklists a download that held nothing asked for", async () => {
      const { worker, blocked } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed: () =>
          Promise.resolve({ filed: new Map(), missing: [aRequestItem().id], refused: new Map() }),
        found: () => [],
      });

      await worker.tick();

      expect((await blocked.list())[0]?.reason).toEqual("It didn’t contain anything requested");
    });

    it("remembers a release a film was missing from, and says on the download why nothing was filed", async () => {
      const { worker, items, downloads } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [
          aSentDownload({
            state: "done",
            contentPath: "/downloads/Dune",
            requestId: aMediaRequest().id,
          }),
        ],
        filed: () =>
          Promise.resolve({ filed: new Map(), missing: [aRequestItem().id], refused: new Map() }),
        found: () => [],
      });

      await worker.tick();

      expect((await theItem(items))?.missingFrom).toEqual([
        { title: aSentDownload().title, infoHash: aSentDownload().remoteId },
      ]);
      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        filingProblem: "It didn’t contain anything requested",
        isUnneeded: true,
      });
    });

    it("says on a finished download a request sent and no longer waits for that nothing will file it", async () => {
      const { worker, downloads } = aWorker({
        items: [aRequestItem({ state: "available" })],
        sent: [
          aSentDownload({ state: "done", requestId: aMediaRequest().id }),
          aSentDownload({ id: "sent-by-hand", state: "done" }),
          aSentDownload({ id: "still-going", requestId: aMediaRequest().id }),
        ],
        found: () => [],
      });

      await worker.tick();

      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        filingProblem: "No request needs it any more, so it won’t be imported automatically",
        isUnneeded: true,
      });
      expect((await downloads.find("sent-by-hand"))?.filingProblem).toBeNull();
      expect((await downloads.find("still-going"))?.filingProblem).toBeNull();
    });

    it("says nothing will file a download that once could not be filed, once no request waits for it", async () => {
      const { worker, downloads } = aWorker({
        items: [aRequestItem({ state: "available" })],
        sent: [
          aSentDownload({
            state: "done",
            requestId: aMediaRequest().id,
            filingProblem: verbatimMessage("Valence can’t access the download"),
            filingProblemCode: "CannotSeeDownload",
          }),
        ],
        found: () => [],
      });

      await worker.tick();

      expect(await downloads.find(aSentDownload().id)).toMatchObject({
        filingProblem: "No request needs it any more, so it won’t be imported automatically",
        filingProblemCode: null,
        isUnneeded: true,
      });
    });

    it("leaves a finished download alone while a release is still being sent", async () => {
      const { worker, downloads } = aWorker({
        items: [aRequestItem({ id: "being-sent", state: "chosen" })],
        sent: [aSentDownload({ state: "done", requestId: aMediaRequest().id })],
        found: () => [],
      });

      await worker.tick();

      expect((await downloads.find(aSentDownload().id))?.filingProblem).toBeNull();
    });
  });

  describe("making sure a download is whole before filing it", () => {
    const MEBIBYTE = 1024 * 1024;
    const folder = { path: "" };
    const filing = () => aRequestItem({ state: "filing", downloadId: aSentDownload().id });
    const finished = () => aSentDownload({ state: "done", contentPath: "/downloads/Episode.mkv" });

    /**
     * Writes the download's one file, never zero but where it is told to leave a stretch.
     *
     * @param hole - Where zeros are left, as a start and a length in bytes, or nothing.
     */
    const theDownload = async (hole: { from: number; bytes: number } | null) => {
      const bytes = new Uint8Array(80 * MEBIBYTE).map((_, at) => (at % 251) + 1);

      if (hole !== null) {
        bytes.fill(0, hole.from, hole.from + hole.bytes);
      }

      await writeFile(join(folder.path, "Episode.mkv"), bytes);
    };

    beforeEach(async () => {
      folder.path = await mkdtemp(join(tmpdir(), "valence-whole-"));
    });

    afterEach(async () => {
      await rm(folder.path, { recursive: true, force: true });
    });

    it("waits for a download its client is working on again rather than filing it", async () => {
      const { worker, items, filed } = aWorker({
        items: [filing()],
        sent: [aSentDownload({ state: "processing", contentPath: "/downloads/Episode.mkv" })],
      });

      await worker.tick();

      expect(filed).not.toHaveBeenCalled();
      expect((await theItem(items))?.state).toBe("downloading");
    });

    it("asks the client to check a download again where a piece of it was never written", async () => {
      await theDownload({ from: 16 * MEBIBYTE, bytes: 16 * MEBIBYTE });

      const { worker, items, filed, recheck } = aWorker({
        items: [filing()],
        sent: [finished()],
        localPath: folder.path,
      });

      await worker.tick();

      expect(recheck).toHaveBeenCalledWith(aSentDownload().id);
      expect(filed).not.toHaveBeenCalled();
      expect(await theItem(items)).toMatchObject({
        state: "downloading",
        problem:
          "Part of Episode.mkv was never written to disk, though qBittorrent says it has all of it",
        problemCode: "DownloadNeverWritten",
      });
    });

    it("files it once its client has checked it again, trusting the check over the zeros, and asks no more", async () => {
      await theDownload({ from: 16 * MEBIBYTE, bytes: 16 * MEBIBYTE });

      const { worker, filed, recheck } = aWorker({
        items: [{ ...filing(), problemCode: "DownloadNeverWritten" }],
        sent: [finished()],
        localPath: folder.path,
      });

      await worker.tick();

      expect(recheck).not.toHaveBeenCalled();
      expect(filed).toHaveBeenCalledOnce();
    });

    it("tries again later where the client cannot check a download", async () => {
      await theDownload({ from: 16 * MEBIBYTE, bytes: 16 * MEBIBYTE });

      const { worker, items, filed } = aWorker({
        items: [filing()],
        sent: [finished()],
        localPath: folder.path,
        rechecks: false,
      });

      await worker.tick();

      expect(filed).not.toHaveBeenCalled();
      expect(await theItem(items)).toMatchObject({ state: "filing", attempts: 1 });
    });

    it("pays no heed to zeros in a file the client was told to skip", async () => {
      const bytes = new Uint8Array(80 * MEBIBYTE).map((_, at) => (at % 251) + 1);

      await mkdir(join(folder.path, "Pack"));
      await writeFile(join(folder.path, "Pack", "Episode 1.mkv"), bytes);
      await writeFile(join(folder.path, "Pack", "Episode 2.mkv"), new Uint8Array(80 * MEBIBYTE));

      const { worker, filed, recheck } = aWorker({
        items: [filing()],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Pack" })],
        localPath: folder.path,
        layout: {
          pieceBytes: MEBIBYTE,
          files: [
            {
              name: "Pack/Episode 1.mkv",
              offsetBytes: 0,
              sizeBytes: 80 * MEBIBYTE,
              isWanted: true,
            },
            {
              name: "Pack/Episode 2.mkv",
              offsetBytes: 80 * MEBIBYTE,
              sizeBytes: 80 * MEBIBYTE,
              isWanted: false,
            },
          ],
        },
      });

      await worker.tick();

      expect(recheck).not.toHaveBeenCalled();
      expect(filed).toHaveBeenCalled();
    });

    it("files a download that is whole", async () => {
      await theDownload(null);

      const { worker, filed, recheck } = aWorker({
        items: [filing()],
        sent: [finished()],
        localPath: folder.path,
      });

      await worker.tick();

      expect(recheck).not.toHaveBeenCalled();
      expect(filed).toHaveBeenCalled();
    });
  });

  describe("judging what is filed", () => {
    const downloading = () =>
      aRequestItem({
        state: "downloading",
        downloadId: aSentDownload().id,
        releaseTitle: BLURAY,
        score: 2200,
      });
    const done = () =>
      aSentDownload({ state: "done", contentPath: "/downloads/valence-films/Dune" });

    it("blocklists a film that turned out not to be what was asked for, and looks for the next best", async () => {
      const why = verbatimMessage("It’s 1080p, which this profile doesn’t allow");
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({
          filed: new Map(),
          missing: [],
          refused: new Map([[aRequestItem().id, why]]),
        }),
      );
      const { worker, blocked, send } = aWorker({
        items: [downloading()],
        sent: [done()],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      expect((await blocked.list())[0]).toMatchObject({
        title: aSentDownload().title,
        reason: why,
      });
      expect(send).toHaveBeenCalled();
    });

    it("remembers and scores a filed copy as what its file was found to be, for judging an upgrade", async () => {
      const path = "/media/Films/Dune (2021)/Dune (2021) [1080p][WEBDL][x264].mkv";
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({
          filed: new Map([[aRequestItem().id, path]]),
          missing: [],
          refused: new Map(),
        }),
      );
      const { worker, items } = aWorker({
        items: [downloading()],
        sent: [done()],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      const item = await theItem(items);

      expect(item).toMatchObject({
        state: "filed",
        filedTitle: "Dune (2021) [1080p][WEBDL][x264]",
      });
      expect(item?.score).toBe(item?.filedScore);
      expect(item?.score).not.toBe(2200);
    });

    it("remembers the release a filed copy came from, by the name of the video it was filed from", async () => {
      const path = "/media/Films/Dune (2021)/Dune (2021) [1080p][WEBDL][x264].mkv";
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({
          filed: new Map([[aRequestItem().id, path]]),
          named: new Map([[aRequestItem().id, "Dune.2021.1080p.WEB-DL.H264-GROUP"]]),
          missing: [],
          refused: new Map(),
        }),
      );
      const { worker, items } = aWorker({
        items: [downloading()],
        sent: [done()],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "filed",
        releaseName: "Dune.2021.1080p.WEB-DL.H264-GROUP",
      });
    });

    it("judges what is filed against the request’s profile", async () => {
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({ filed: new Map(), missing: [], refused: new Map() }),
      );
      const { worker } = aWorker({
        requests: [aMediaRequest({ profileId: "6ba7b810-9dad-11d1-80b4-00c04fd430ca" })],
        profiles: [
          aProfile({
            id: "6ba7b810-9dad-11d1-80b4-00c04fd430ca",
            qualities: ["remux-2160p", "bluray-2160p", "webdl-2160p", "webrip-2160p", "hdtv-2160p"],
          }),
        ],
        items: [downloading()],
        sent: [done()],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      const refuses = filed.mock.lastCall?.[5];

      expect(refuses?.({ resolution: "1080p" })).toEqual(
        "It’s 1080p, which this profile doesn’t allow",
      );
      expect(refuses?.({ resolution: "2160p" })).toBeNull();
    });

    it("files whatever an episode picked by hand turns out to be", async () => {
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({ filed: new Map(), missing: [], refused: new Map() }),
      );
      const { worker } = aWorker({
        items: [{ ...downloading(), isPickedByHand: true }],
        sent: [done()],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      expect(filed.mock.lastCall?.[5]?.({ resolution: "480p", source: "cam" })).toBeNull();
    });

    it("files whatever a release picked by hand turns out to be", async () => {
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({ filed: new Map(), missing: [], refused: new Map() }),
      );
      const { worker } = aWorker({
        requests: [aMediaRequest({ isPickedByHand: true })],
        items: [downloading()],
        sent: [done()],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      expect(filed.mock.lastCall?.[5]?.({ resolution: "480p", source: "cam" })).toBeNull();
    });
  });

  describe("judging what a download holds", () => {
    const FOUR_K = aProfile({
      id: "6ba7b810-9dad-11d1-80b4-00c04fd430c9",
      name: "4K",
      qualities: ["remux-2160p", "bluray-2160p", "webdl-2160p", "webrip-2160p", "hdtv-2160p"],
    });
    const TELESYNC = "Spider-Man.Brand.New.Day.2026.V3.1080p.TELESYNC.x264-DKS_rxl1.mp4";

    it("refuses what a release holds where its files are not what the request asked for", async () => {
      const { worker } = aWorker({
        requests: [aMediaRequest({ profileId: FOUR_K.id })],
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        profiles: [FOUR_K],
      });

      expect(await worker.judgeFiles(aSentDownload(), [TELESYNC])).toEqual({
        refusal: `Its file, ${TELESYNC}, is a telesync, which this profile doesn’t allow`,
        skipping: [],
      });
    });

    it("takes what a release holds where its files are what was asked for", async () => {
      const { worker } = aWorker({
        requests: [aMediaRequest({ profileId: FOUR_K.id })],
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        profiles: [FOUR_K],
      });

      expect(
        await worker.judgeFiles(aSentDownload(), ["Film.2026.2160p.WEB-DL.H.265-GRP.mkv"]),
      ).toEqual(NOTHING_JUDGED);
    });

    it("leaves a release somebody picked by hand as they picked it", async () => {
      const { worker } = aWorker({
        requests: [aMediaRequest({ profileId: FOUR_K.id, isPickedByHand: true })],
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        profiles: [FOUR_K],
      });

      expect(await worker.judgeFiles(aSentDownload(), [TELESYNC])).toEqual(NOTHING_JUDGED);
    });

    it("cannot say yet while a release is still being sent", async () => {
      const { worker } = aWorker({
        requests: [aMediaRequest({ profileId: FOUR_K.id })],
        items: [aRequestItem({ state: "chosen", downloadId: null })],
        profiles: [FOUR_K],
      });

      await expect(worker.judgeFiles(aSentDownload(), [TELESYNC])).rejects.toThrow(
        "It is not yet known which request it was sent for",
      );
    });

    it("leaves a release picked by hand for one episode as it was picked", async () => {
      const { worker } = aWorker({
        requests: [aMediaRequest({ profileId: FOUR_K.id })],
        items: [
          aRequestItem({
            state: "downloading",
            downloadId: aSentDownload().id,
            isPickedByHand: true,
          }),
        ],
        profiles: [FOUR_K],
      });

      expect(await worker.judgeFiles(aSentDownload(), [TELESYNC])).toEqual(NOTHING_JUDGED);
    });

    it("says nothing of a download no request is waiting on", async () => {
      const { worker } = aWorker({ items: [], profiles: [FOUR_K] });

      expect(await worker.judgeFiles(aSentDownload(), [TELESYNC])).toEqual(NOTHING_JUDGED);
    });

    describe("a series pack", () => {
      const PACK = "Example.Show.S01.2160p.WEB-DL.x264-GRP";
      const SHOW = aMediaRequest({
        kind: "series",
        tmdbId: 1,
        title: "Example Show",
        year: 2025,
        libraryId: "series",
        libraryPath: "/media/Series",
        profileId: FOUR_K.id,
      });
      const download = aSentDownload({ title: PACK, libraryKind: "shows" });
      const video = (episode: number) =>
        `${PACK}/Example.Show.S01E0${episode.toString()}.2160p.WEB-DL.x264-GRP.mkv`;
      const episode = (number: number, overrides: Partial<RequestItemRecord> = {}) =>
        aRequestItem({
          id: `episode-${number.toString()}`,
          season: 1,
          episode: number,
          title: `Episode ${number.toString()}`,
          airDate: `2025-01-0${number.toString()}`,
          indexerId: anIndexer().id,
          ...overrides,
        });
      const chosen = (number: number) =>
        episode(number, {
          state: "downloading",
          downloadId: download.id,
          releaseTitle: PACK,
          score: 7,
        });
      const aShowWorker = (items: RequestItemRecord[], privacy: Indexer["privacy"]) =>
        aWorker({
          requests: [SHOW],
          items,
          sent: [download],
          profiles: [FOUR_K],
          kept: [anIndexer({ privacy })],
        });

      it("fetches every episode still wanted that its files hold, and lets go of those it lacks", async () => {
        const { worker, items, said } = aShowWorker(
          [
            episode(1, { state: "available" }),
            chosen(2),
            chosen(3),
            episode(4, { state: "wanted" }),
            chosen(5),
          ],
          "public",
        );

        expect(await worker.judgeFiles(download, [1, 2, 3, 4].map(video))).toEqual({
          refusal: null,
          skipping: [video(1)],
        });
        expect(await items.find("episode-4")).toMatchObject({
          state: "downloading",
          downloadId: download.id,
          releaseTitle: PACK,
          score: 7,
        });
        expect(await items.find("episode-5")).toMatchObject({
          state: "wanted",
          downloadId: null,
          problem: "It isn’t in the files of the release chosen for it",
          missingFrom: [{ title: PACK, infoHash: download.remoteId }],
        });
        expect(await items.find("episode-2")).toMatchObject({ downloadId: download.id });
        expect(said.map((line) => line.message.message)).toEqual(
          expect.arrayContaining([
            `The files of ${PACK} contain another episode still wanted, so it’s downloading that too`,
            `${PACK} doesn’t contain an episode it was chosen for, so that episode is wanted again`,
          ]),
        );
      });

      it("fetches an episode still waiting to air that its files hold, as a streamer puts out a season at once", async () => {
        const { worker, items } = aShowWorker(
          [chosen(1), episode(2, { state: "waiting", airDate: "2099-01-08" })],
          "public",
        );

        expect(await worker.judgeFiles(download, [1, 2].map(video))).toEqual(NOTHING_JUDGED);
        expect(await items.find("episode-2")).toMatchObject({
          state: "downloading",
          downloadId: download.id,
          releaseTitle: PACK,
        });
      });

      it("leaves out the videos of episodes already on their way in another download", async () => {
        const { worker, items } = aShowWorker(
          [
            episode(1, { state: "downloading", downloadId: "another-download" }),
            chosen(2),
            episode(3, { state: "available" }),
          ],
          "public",
        );

        expect(await worker.judgeFiles(download, [1, 2, 3].map(video))).toEqual({
          refusal: null,
          skipping: [video(1), video(3)],
        });
        expect(await items.find("episode-1")).toMatchObject({ downloadId: "another-download" });
      });

      it("lets an episode its files lack wait for its air date again where it has not aired", async () => {
        const { worker, items } = aShowWorker(
          [
            chosen(1),
            episode(2, { state: "downloading", downloadId: download.id, airDate: "2099-01-08" }),
          ],
          "public",
        );

        await worker.judgeFiles(download, [video(1)]);

        expect(await items.find("episode-2")).toMatchObject({
          state: "waiting",
          downloadId: null,
          missingFrom: [{ title: PACK, infoHash: download.remoteId }],
        });
      });

      it("fetches the whole of a torrent from a private tracker, to seed as it asks", async () => {
        const { worker } = aShowWorker([episode(1, { state: "available" }), chosen(2)], "private");

        expect(await worker.judgeFiles(download, [1, 2].map(video))).toEqual(NOTHING_JUDGED);
      });

      it("refuses it where its files hold no episode still wanted, remembering what they lack", async () => {
        const { worker, items } = aShowWorker(
          [episode(1, { state: "available" }), chosen(5)],
          "public",
        );

        expect(await worker.judgeFiles(download, [1, 2].map(video))).toEqual({
          refusal: "Its files don’t contain any episode still wanted",
          skipping: [],
        });
        expect(await items.find("episode-5")).toMatchObject({
          state: "downloading",
          missingFrom: [{ title: PACK, infoHash: download.remoteId }],
        });
      });

      it("asks again later while something else is being done to the series", async () => {
        const gate: { open: () => void } = { open: () => undefined };
        const shut = new Promise<void>((resolve) => {
          gate.open = resolve;
        });
        const filed = vi.fn<typeof fileDownload>(() =>
          shut.then(() => ({ filed: new Map(), missing: [], refused: new Map() })),
        );
        const other = aSentDownload({
          id: "other",
          remoteId: "d12fe1c06bba254a9dc9f519b335aa7c1367a88a",
          state: "done",
          contentPath: "/downloads/Other",
          libraryKind: "shows",
        });
        const { worker } = aWorker({
          requests: [SHOW],
          items: [chosen(2), episode(3, { state: "filing", downloadId: other.id })],
          sent: [download, other],
          profiles: [FOUR_K],
          kept: [anIndexer({ privacy: "public" })],
          filed,
          found: () => [],
        });

        const ticking = worker.tick();

        await vi.waitFor(() => {
          expect(filed).toHaveBeenCalled();
        });
        await expect(worker.judgeFiles(download, [video(2)])).rejects.toThrow(
          "Its request is busy",
        );

        gate.open();
        await ticking;

        expect(await worker.judgeFiles(download, [video(2)])).toEqual(NOTHING_JUDGED);
      });

      it("forgets what a release lacked once it is let back from the blocklist", async () => {
        const { worker, items, blocked } = aWorker({
          requests: [SHOW],
          items: [
            episode(5, {
              missingFrom: [
                { title: PACK, infoHash: null },
                { title: "Another.Release", infoHash: null },
              ],
            }),
          ],
          blocked: [
            {
              id: "blocked-pack",
              requestId: SHOW.id,
              title: PACK,
              infoHash: null,
              indexerId: null,
              reason: verbatimMessage("Its files don’t contain any episode still wanted"),
              at: AT.toISOString(),
            },
          ],
        });

        expect(await worker.unblock("blocked-pack")).toBe(true);
        expect((await items.find("episode-5"))?.missingFrom).toEqual([
          { title: "Another.Release", infoHash: null },
        ]);
        expect(await blocked.list()).toEqual([]);
        expect(await worker.unblock("blocked-pack")).toBe(false);
      });

      it("keeps what somebody picked by hand where its videos’ names leave out what they picked it for", async () => {
        const { worker, items } = aShowWorker(
          [episode(1, { state: "available" }), { ...chosen(5), isPickedByHand: true }],
          "public",
        );

        expect(await worker.judgeFiles(download, [video(1)])).toEqual(NOTHING_JUDGED);
        expect(await items.find("episode-5")).toMatchObject({
          state: "downloading",
          downloadId: download.id,
          missingFrom: [],
        });
      });

      it("changes nothing where no video’s name says which episode it is", async () => {
        const { worker, items } = aShowWorker([chosen(2)], "public");

        expect(await worker.judgeFiles(download, [`${PACK}/Part One.mkv`])).toEqual(NOTHING_JUDGED);
        expect(await items.find("episode-2")).toMatchObject({
          state: "downloading",
          missingFrom: [],
        });
      });
    });

    describe("a song fetched in a public torrent", () => {
      const INDEXER = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
      const aSong = (id: string, title: string, place: number) =>
        aMediaRequest({
          id,
          kind: "song",
          title,
          artistName: "Daft Punk",
          song: {
            recordingId: "0a6e234d-0c9d-41e0-bce7-5c0ca09befbd",
            albumMusicBrainzId: "00054665-89fa-33d5-a8f0-1728ea8c32c3",
            album: "Homework",
            place,
            disc: null,
          },
        });
      const TRACKS = ["01 - Daftendirekt.flac", "03 - Revolution 909.flac", "04 - Da Funk.flac"];

      it("keeps every song asked for in the same torrent, and lets back in what was left out", async () => {
        const download = aSentDownload({ title: "Daft Punk - Homework (1997) [FLAC]" });
        const { worker } = aWorker({
          requests: [aSong("909", "Revolution 909", 3), aSong("funk", "Da Funk", 4)],
          items: [
            aRequestItem({
              id: "a",
              requestId: "909",
              title: "Revolution 909",
              state: "downloading",
              downloadId: download.id,
              indexerId: INDEXER,
            }),
            aRequestItem({
              id: "b",
              requestId: "funk",
              title: "Da Funk",
              state: "downloading",
              downloadId: download.id,
              indexerId: INDEXER,
            }),
          ],
          sent: [download],
          kept: [anIndexer({ id: INDEXER, privacy: "public" })],
        });

        expect(await worker.judgeFiles(download, [], TRACKS)).toEqual({
          refusal: null,
          skipping: ["01 - Daftendirekt.flac"],
          letting: ["03 - Revolution 909.flac", "04 - Da Funk.flac"],
        });
      });

      it("goes by the song’s title alone in its single, not by its place on the album", async () => {
        const download = aSentDownload({ title: "Daft Punk - Revolution 909 [FLAC]" });
        const { worker } = aWorker({
          requests: [aSong("909", "Revolution 909", 3)],
          items: [
            aRequestItem({
              id: "a",
              requestId: "909",
              title: "Revolution 909",
              state: "downloading",
              downloadId: download.id,
              indexerId: INDEXER,
            }),
          ],
          sent: [download],
          kept: [anIndexer({ id: INDEXER, privacy: "public" })],
        });

        expect(
          await worker.judgeFiles(
            download,
            [],
            [
              "01 - Revolution 909 (Radio Edit).flac",
              "02 - Revolution 909 (Instrumental).flac",
              "03 - B-side.flac",
            ],
          ),
        ).toMatchObject({ skipping: [] });
      });
    });
  });

  describe("music", () => {
    const PINK_FLOYD = aMediaRequest({
      kind: "artist",
      tmdbId: null,
      musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
      title: "Pink Floyd",
      artistName: "Pink Floyd",
      year: null,
      libraryId: "music",
      libraryPath: "/media/Music",
      releaseTypes: ["album"],
      runtimeMinutes: null,
    });
    const THE_WALL = aRequestItem({
      requestId: PINK_FLOYD.id,
      musicBrainzId: "a4c2e8f0-9d1b-3c5e-8f7a-2b4d6e8f0a1c",
      title: "The Wall",
      airDate: "1979-11-30",
    });

    it("searches music for an album by its artist and title, and fetches it into music", async () => {
      const { worker, searched, send, items } = aWorker({
        requests: [PINK_FLOYD],
        items: [THE_WALL],
        found: () => [
          aRelease("Pink Floyd - Animals (1977) [FLAC]"),
          aRelease("Pink Floyd - The Wall (2011 Remaster) [FLAC]"),
          aRelease("Pink Floyd - The Wall (1979) [MP3 320]"),
        ],
      });

      await worker.tick();

      expect(searched[0]).toEqual({
        query: "Pink Floyd The Wall",
        mode: "music",
        artist: "Pink Floyd",
        album: "The Wall",
      });
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Pink Floyd - The Wall (2011 Remaster) [FLAC]",
          libraryKind: "music",
        }),
      );
      expect(await theItem(items)).toMatchObject({ state: "downloading" });
    });

    it("files a finished album by its tags, and says which album arrived where", async () => {
      const folder = "/media/Music/Pink Floyd/The Wall (1979)";
      const filedMusic = vi.fn<typeof fileAlbum>(() =>
        Promise.resolve({
          filed: new Map([[THE_WALL.id, folder]]),
          missing: [],
          refused: new Map(),
          trackCounts: new Map(),
        }),
      );
      const { worker, items, events, filed } = aWorker({
        requests: [PINK_FLOYD],
        items: [{ ...THE_WALL, state: "downloading", downloadId: aSentDownload().id }],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/The Wall" })],
        filedMusic,
      });

      await worker.tick();

      expect(filedMusic).toHaveBeenCalledWith(
        expect.objectContaining({ artistName: "Pink Floyd" }),
        [expect.objectContaining({ title: "The Wall" })],
        "/downloads/The Wall",
        true,
      );
      expect(filed).not.toHaveBeenCalled();
      expect(await theItem(items)).toMatchObject({ state: "filed", filePath: folder });
      expect(await events.pending()).toMatchObject([
        {
          kind: "filed",
          requestKind: "artist",
          tmdbId: null,
          musicBrainzId: THE_WALL.musicBrainzId,
          libraryId: "music",
          folder,
        },
      ]);
    });

    it("says how many tracks came, and blocks the release so a complete one is looked for", async () => {
      const folder = "/media/Music/Pink Floyd/The Wall (1979)";
      const filedMusic = vi.fn<typeof fileAlbum>(() =>
        Promise.resolve({
          filed: new Map([[THE_WALL.id, folder]]),
          missing: [],
          refused: new Map(),
          trackCounts: new Map([[THE_WALL.id, 12]]),
        }),
      );
      const { worker, items, blocked } = aWorker({
        requests: [PINK_FLOYD],
        items: [
          {
            ...THE_WALL,
            state: "downloading",
            downloadId: aSentDownload().id,
            trackCount: 14,
          },
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/The Wall" })],
        filedMusic,
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "filed",
        filedTrackCount: 12,
        problem: { message: "Only 12 of its 14 tracks came. Looking for a complete copy." },
      });
      expect((await blocked.list()).map((one) => one.reason.message)).toEqual([
        "It was missing tracks.",
      ]);
    });
  });

  describe("upgrading", () => {
    const UPGRADING = aProfile({
      isUpgrading: true,
      libraryIds: ["films"],
      qualities: ["bluray-1080p", "webdl-1080p", "bluray-720p", "webdl-720p"],
      cutoff: "bluray-1080p",
    });

    const HERE = aRequestItem({
      state: "available",
      filePath: "/media/Films/Dune (2021)/Dune (2021).mkv",
      releaseTitle: WEB,
      score: 2100,
      filedTitle: WEB,
      filedScore: 2100,
    });

    it("fetches something better when the profile would still upgrade", async () => {
      const { worker, send } = aWorker({ items: [HERE], profiles: [UPGRADING] });

      await worker.searchMissing();

      expect(send).toHaveBeenCalledWith(expect.objectContaining({ title: BLURAY }));
    });

    it("leaves alone what is as good as the profile goes", async () => {
      const { worker, searched } = aWorker({
        items: [{ ...HERE, filedTitle: BLURAY, releaseTitle: BLURAY }],
        profiles: [UPGRADING],
      });

      await worker.searchMissing();

      expect(searched).toEqual([]);
    });

    it("goes back to what is here when an upgrade fails", async () => {
      const { worker, items } = aWorker({
        items: [
          {
            ...HERE,
            state: "downloading",
            downloadId: aSentDownload().id,
            releaseTitle: BLURAY,
            score: 2200,
          },
        ],
        sent: [
          aSentDownload({ state: "failed", problem: verbatimMessage("Gone"), problemCode: null }),
        ],
        profiles: [UPGRADING],
      });

      await worker.tick();

      expect(await theItem(items)).toMatchObject({
        state: "available",
        releaseTitle: WEB,
        score: 2100,
      });
    });
  });

  describe("reading the newest releases", () => {
    it("fetches a wanted film the moment it turns up", async () => {
      const { worker, searched, send } = aWorker({
        items: [aRequestItem({ lastSearchedAt: AT.toISOString() })],
      });

      await worker.pollFeeds();

      expect(searched).toEqual([{ query: "", mode: "search" }]);
      expect(send).toHaveBeenCalled();
    });

    it("fetches an episode that turns up before the day it is listed to air", async () => {
      const { worker, send, items } = aWorker({
        requests: [SEVERANCE],
        items: [
          aRequestItem({
            requestId: SEVERANCE.id,
            season: 2,
            episode: 3,
            airDate: "2099-01-01",
            state: "waiting",
          }),
        ],
        found: () => [aRelease("Severance.S02E03.1080p.WEB-DL.x264-GRP")],
      });

      await worker.pollFeeds();

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Severance.S02E03.1080p.WEB-DL.x264-GRP" }),
      );
      expect(await theItem(items)).toMatchObject({ state: "downloading" });
    });

    it("reads them only from the indexers that serve what is wanted", async () => {
      const kept = [
        anIndexer({ id: "00000000-0000-4000-8000-000000000001", libraryIds: ["music"] }),
        anIndexer({ id: "00000000-0000-4000-8000-000000000002" }),
      ];
      const { worker, searchedAmong } = aWorker({
        kept,
        items: [aRequestItem({ lastSearchedAt: AT.toISOString() })],
      });

      await worker.pollFeeds();

      expect(searchedAmong).toEqual([["00000000-0000-4000-8000-000000000002"]]);
    });

    it("leaves a film that is not out yet for the day its profile waits for", async () => {
      const { worker, searched, send } = aWorker({
        items: [aRequestItem({ airDate: "2099-01-01", state: "waiting" })],
      });

      await worker.pollFeeds();

      expect(searched).toEqual([]);
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe("filing what was sent by hand", () => {
    const BY_HAND = aSentDownload({
      title: "The.Matrix.1999.1080p.BrRip.x264-QUOKKA",
      state: "done",
      contentPath: "/downloads/The Matrix (1999) [1080p]",
      libraryId: "films",
      libraryPath: "/media/Films",
    });

    it("files a finished film into the library it was sent for, named from the release", async () => {
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({
          filed: new Map([["film", "/media/Films/The Matrix (1999)/The Matrix (1999).mp4"]]),
          missing: [],
          refused: new Map(),
        }),
      );
      const { worker, downloads, events } = aWorker({
        requests: [],
        items: [],
        sent: [BY_HAND],
        filed,
        localPath: "/srv/downloads",
      });

      await worker.tick();

      expect(filed).toHaveBeenCalledWith(
        {
          libraryPath: "/media/Films",
          libraryFolder: null,
          seasonFolders: [],
          title: "The Matrix",
          year: 1999,
        },
        [
          {
            id: "film",
            season: null,
            episode: null,
            title: "",
            airDate: null,
            filePath: null,
            releaseTitle: "The.Matrix.1999.1080p.BrRip.x264-QUOKKA",
          },
        ],
        "/srv/downloads/The Matrix (1999) [1080p]",
        true,
        expect.any(Function),
      );
      expect((await downloads.find(BY_HAND.id))?.filedInto).toBe("/media/Films/The Matrix (1999)");
      expect(await events.pending()).toMatchObject([
        { kind: "imported", libraryId: "films", folder: "/media/Films/The Matrix (1999)" },
      ]);

      await worker.tick();

      expect(filed).toHaveBeenCalledTimes(1);
    });

    it("files a finished album into the music library it was sent for, by its tags", async () => {
      const folder = "/media/Music/Pink Floyd/The Wall (1979)";
      const filedMusic = vi.fn<typeof fileAlbum>(() =>
        Promise.resolve({
          filed: new Map([["album", folder]]),
          missing: [],
          refused: new Map(),
          trackCounts: new Map(),
        }),
      );
      const { worker, downloads } = aWorker({
        requests: [],
        items: [],
        sent: [
          {
            ...BY_HAND,
            title: "Pink Floyd - The Wall (1979) [FLAC]",
            contentPath: "/downloads/The Wall",
            libraryId: "music",
            libraryKind: "music",
            libraryPath: "/media/Music",
          },
        ],
        filedMusic,
      });

      await worker.tick();

      expect(filedMusic).toHaveBeenCalledWith(
        {
          kind: "album",
          libraryPath: "/media/Music",
          title: "Pink Floyd",
          artistName: "Pink Floyd",
        },
        [{ id: "album", title: "The Wall", airDate: null, filePath: null, heldQuality: null }],
        "/downloads/The Wall",
        true,
      );
      expect((await downloads.find(BY_HAND.id))?.filedInto).toBe(folder);
    });

    it("leaves alone what was fetched for a request, or for no library, or is not finished", async () => {
      const filed = vi.fn<typeof fileDownload>();
      const { worker } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: BY_HAND.id })],
        sent: [
          { ...BY_HAND, state: "downloading" },
          { ...BY_HAND, id: "3f2504e0-4f89-41d3-9a0c-0305e82c3302", libraryPath: null },
          { ...BY_HAND, id: "3f2504e0-4f89-41d3-9a0c-0305e82c3303", libraryKind: "books" },
        ],
        filed,
      });

      await worker.tick();

      expect(filed).not.toHaveBeenCalled();
    });

    it("says why a download sent by hand could not be filed, and gives up in the end", async () => {
      const { worker, downloads } = aWorker({
        requests: [],
        items: [],
        sent: [
          { ...BY_HAND, contentPath: null },
          { ...BY_HAND, id: "3f2504e0-4f89-41d3-9a0c-0305e82c3302", title: "" },
          { ...BY_HAND, id: "3f2504e0-4f89-41d3-9a0c-0305e82c3303" },
          { ...BY_HAND, id: "3f2504e0-4f89-41d3-9a0c-0305e82c3304", filingAttempts: 5 },
        ],
        filed: () => Promise.resolve({ filed: new Map(), missing: ["film"], refused: new Map() }),
      });

      await worker.tick();

      expect(
        (await downloads.list()).map((one) => [one.filingProblem, one.filingAttempts]),
      ).toEqual([
        ["qBittorrent hasn’t reported where it saved the download", 1],
        ["Its name doesn’t identify what it is", 1],
        ["Couldn’t import any video from it", 1],
        [null, 5],
      ]);
    });

    it("says why filing failed", async () => {
      const { worker, downloads } = aWorker({
        requests: [],
        items: [],
        sent: [BY_HAND],
        filed: () => Promise.reject(new Error("EACCES")),
      });

      await worker.tick();

      expect((await downloads.find(BY_HAND.id))?.filingProblem).toEqual(
        "Couldn’t import it: EACCES",
      );
    });

    it("says where to set the folder when the download cannot be seen", async () => {
      const { worker, downloads } = aWorker({
        requests: [],
        items: [],
        sent: [BY_HAND],
        filed: () => Promise.reject(Object.assign(new Error("ENOENT"), { code: "ENOENT" })),
      });

      await worker.tick();

      expect(await downloads.find(BY_HAND.id)).toMatchObject({
        filingProblem:
          "Valence can’t access /downloads/The Matrix (1999) [1080p], where qBittorrent saved it. On the Downloads page, set the download path for qBittorrent both as it sees it and as Valence sees it.",
        filingProblemCode: "CannotSeeDownload",
        filingAttempts: 0,
      });
    });

    it("says to set PUID and PGID when it may not write into the library, without counting it", async () => {
      const { worker, downloads } = aWorker({
        requests: [],
        items: [],
        sent: [BY_HAND],
        filed: () =>
          Promise.reject(new NotAllowedThere("/media/Films", "user 1000 and group 1000")),
      });

      await worker.tick();

      expect(await downloads.find(BY_HAND.id)).toMatchObject({
        filingProblem:
          "The requests service, running as user 1000 and group 1000, doesn’t have permission to write to /media/Films. Set its PUID and PGID to the owner of your media folders.",
        filingProblemCode: "MayNotWriteToLibrary",
        filingAttempts: 0,
      });
    });

    it("says the same of a refusal from anywhere else in filing", async () => {
      const { worker, downloads } = aWorker({
        requests: [],
        items: [],
        sent: [BY_HAND],
        filed: () =>
          Promise.reject(
            Object.assign(new Error("EACCES: permission denied, rename 'a' -> 'b'"), {
              code: "EACCES",
            }),
          ),
      });

      await worker.tick();

      expect(await downloads.find(BY_HAND.id)).toMatchObject({
        filingProblem:
          "The requests service doesn’t have permission to write to the destination folder (EACCES: permission denied, rename 'a' -> 'b'). Set its PUID and PGID to the owner of your media folders.",
        filingProblemCode: "MayNotWriteToLibrary",
        filingAttempts: 0,
      });
    });

    it("keeps trying to file for a request while it may not write into the library", async () => {
      const { worker, items } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id, attempts: 4 })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed: () =>
          Promise.reject(new NotAllowedThere("/media/Films", "user 1000 and group 1000")),
      });

      await worker.tick();

      expect((await items.list())[0]).toMatchObject({
        state: "filing",
        attempts: 4,
        problem:
          "The requests service, running as user 1000 and group 1000, doesn’t have permission to write to /media/Films. Set its PUID and PGID to the owner of your media folders.",
        problemCode: "MayNotWriteToLibrary",
      });
    });

    it("keeps trying to file for a request while its download cannot be seen", async () => {
      const { worker, items } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id, attempts: 4 })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed: () => Promise.reject(Object.assign(new Error("ENOENT"), { code: "ENOENT" })),
      });

      await worker.tick();

      expect((await items.list())[0]).toMatchObject({ state: "filing", attempts: 4 });
    });

    it("takes a download to file into the library asked for at once, and files it on the next pass", async () => {
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({ filed: new Map([["film", "/x"]]), missing: [], refused: new Map() }),
      );
      const { worker, downloads, board, scheduled } = aWorker({
        requests: [],
        items: [],
        sent: [
          { ...BY_HAND, libraryId: null, libraryPath: null, filingAttempts: 5, isUnneeded: true },
        ],
        filed,
      });

      const now = await worker.fileNow(BY_HAND.id, { id: "films", path: "/media/Films" });

      expect(now).toMatchObject({
        libraryId: "films",
        filedInto: null,
        filingAttempts: 0,
        isUnneeded: false,
      });
      expect(filed).not.toHaveBeenCalled();
      expect(board.stateOf(BY_HAND.id)).toBe("waiting");
      expect(scheduled).toHaveLength(1);

      await worker.tick();

      expect(await downloads.find(BY_HAND.id)).toMatchObject({
        filedInto: "/media/Films/The Matrix (1999)",
      });
      expect(board.stateOf(BY_HAND.id)).toBeNull();
      expect(await worker.fileNow("gone", { id: "films", path: "/media/Films" })).toBeNull();
    });

    it("asks which library to file a download into where no request decides", async () => {
      const { worker } = aWorker({ requests: [], items: [], sent: [BY_HAND] });

      expect(await worker.fileNow(BY_HAND.id, null)).toBe("noLibrary");
    });

    it("puts a download a request fetched first in line, with no library to choose", async () => {
      const { worker, board, scheduled } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: BY_HAND.id })],
        sent: [{ ...BY_HAND, libraryId: null, libraryPath: null }],
      });

      expect(await worker.fileNow(BY_HAND.id, null)).toMatchObject({ id: BY_HAND.id });
      expect(board.stateOf(BY_HAND.id)).toBe("waiting");
      expect(scheduled).toHaveLength(1);
    });

    it("takes a request’s download that had stopped trying back to filing, once asked to import it", async () => {
      const { worker, items } = aWorker({
        items: [aRequestItem({ state: "failed", downloadId: BY_HAND.id, attempts: 5 })],
        sent: [BY_HAND],
      });

      await worker.fileNow(BY_HAND.id, null);

      expect(await theItem(items)).toMatchObject({ state: "filing", attempts: 0 });
    });

    it("files what was asked for first, then the rest", async () => {
      const order: string[] = [];
      const filed = vi.fn<typeof fileDownload>((_request, _items, path) => {
        order.push(path);

        return Promise.resolve({
          filed: new Map([["film", "/x"]]),
          missing: [],
          refused: new Map(),
        });
      });
      const later = aSentDownload({
        ...BY_HAND,
        id: "6f0c1a28-7d4f-4a7e-9a2b-1c2d3e4f5a6b",
        contentPath: "/downloads/Later",
      });
      const { worker } = aWorker({ requests: [], items: [], sent: [BY_HAND, later], filed });

      await worker.fileNow(later.id, { id: "films", path: "/media/Films" });
      await worker.tick();

      expect(order[0]).toBe("/downloads/Later");
    });

    it("says which download is importing while it imports, and that the rest are waiting", async () => {
      const seen: string[] = [];
      const other = aSentDownload({
        ...BY_HAND,
        id: "6f0c1a28-7d4f-4a7e-9a2b-1c2d3e4f5a6b",
        contentPath: "/downloads/Other",
      });
      const states = () =>
        `${String(board.stateOf(BY_HAND.id))}/${String(board.stateOf(other.id))}`;
      const filed = vi.fn<typeof fileDownload>(() => {
        seen.push(states());

        return Promise.resolve({
          filed: new Map([["film", "/x"]]),
          missing: [],
          refused: new Map(),
        });
      });
      const { worker, board } = aWorker({ requests: [], items: [], sent: [BY_HAND, other], filed });

      await worker.tick();

      expect(seen).toEqual(["importing/waiting", "null/importing"]);
      expect(states()).toBe("null/null");
    });

    it("says a request’s download is importing while it imports", async () => {
      let during: string | null = null;
      const filed = vi.fn<typeof fileDownload>(() => {
        during = board.stateOf(aSentDownload().id);

        return Promise.resolve({
          filed: new Map([[aRequestItem().id, "/media/Films/Dune (2021)/Dune (2021).mkv"]]),
          missing: [],
          refused: new Map(),
        });
      });
      const { worker, board } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed,
      });

      await worker.tick();

      expect(during).toBe("importing");
      expect(board.stateOf(aSentDownload().id)).toBeNull();
    });

    it("hands on how far an import has got, for the download being imported", async () => {
      let during: FilingProgress | null = null;
      const filed = vi.fn<typeof fileDownload>(() => {
        placing.getStore()?.({
          how: "copying",
          name: "Dune (2021).mkv",
          into: "/media/Films/Dune (2021)",
          doneBytes: 3,
          totalBytes: 10,
        });
        during = board.progressOf(aSentDownload().id);

        return Promise.resolve({
          filed: new Map([[aRequestItem().id, "/media/Films/Dune (2021)/Dune (2021).mkv"]]),
          missing: [],
          refused: new Map(),
        });
      });
      const { worker, board } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed,
      });

      await worker.tick();

      expect(during).toMatchObject({ how: "copying", doneBytes: 3, totalBytes: 10 });
      expect(board.progressOf(aSentDownload().id)).toBeNull();
    });

    it("files only the downloads asked for first, leaving the rest of their request for after", async () => {
      const order: string[] = [];
      const filed = vi.fn<typeof fileDownload>((_request, items, path) => {
        order.push(path);

        return Promise.resolve({
          filed: new Map(items.map((item) => [item.id, `/media/${item.id}.mkv`])),
          missing: [],
          refused: new Map(),
        });
      });
      const other = aSentDownload({
        id: "6f0c1a28-7d4f-4a7e-9a2b-1c2d3e4f5a6b",
        state: "done",
        contentPath: "/downloads/Other episode",
      });
      const byHand = aSentDownload({
        ...BY_HAND,
        id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
        contentPath: "/downloads/By hand",
      });
      const { worker } = aWorker({
        items: [
          aRequestItem({ state: "filing", downloadId: aSentDownload().id }),
          aRequestItem({
            id: "2d7b8c9e-1f2a-4b3c-8d4e-5f6a7b8c9d0e",
            state: "filing",
            downloadId: other.id,
          }),
        ],
        sent: [
          aSentDownload({ state: "done", contentPath: "/downloads/Asked episode" }),
          other,
          byHand,
        ],
        filed,
      });

      await worker.fileNow(aSentDownload().id, null);
      await worker.fileNow(byHand.id, { id: "films", path: "/media/Films" });
      await worker.tick();

      expect(order).toEqual([
        "/downloads/Asked episode",
        "/downloads/By hand",
        "/downloads/Other episode",
      ]);
    });

    it("stops saying a download is importing as soon as its attempt ends", async () => {
      let after: string | null = "unset";
      const { worker, board } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed: () => Promise.reject(new Error("disk full")),
        handOff: {
          step: () => {
            after = board.stateOf(aSentDownload().id);

            return Promise.resolve();
          },
        },
      });

      await worker.tick();

      expect(after).toBeNull();
    });

    it("refuses to import now a download whose request is not going ahead", async () => {
      const { worker } = aWorker({
        requests: [aMediaRequest({ approval: "refused" })],
        items: [aRequestItem({ state: "failed", downloadId: BY_HAND.id })],
        sent: [BY_HAND],
      });

      expect(await worker.fileNow(BY_HAND.id, null)).toBe("notGoingAhead");
    });

    it("imports into the library chosen last, where it was changed while an import was under way", async () => {
      const into: string[] = [];
      let store: ReturnType<typeof aWorker>["downloads"] | null = null;
      const filed = vi.fn<typeof fileDownload>(async (request) => {
        into.push(request.libraryPath);

        if (into.length === 1) {
          await store?.update(BY_HAND.id, { libraryId: "other", libraryPath: "/media/Other" });
        }

        return { filed: new Map([["film", "/x"]]), missing: [], refused: new Map() };
      });
      const { worker, downloads } = aWorker({ requests: [], items: [], sent: [BY_HAND], filed });

      store = downloads;
      await worker.tick();

      expect((await downloads.find(BY_HAND.id))?.filedInto).toBeNull();

      await worker.tick();

      expect(into).toEqual(["/media/Films", "/media/Other"]);
      expect((await downloads.find(BY_HAND.id))?.filedInto).toBe("/media/Other/The Matrix (1999)");
    });

    it("stops saying a failed download is importing before turning to the next one", async () => {
      const second = aSentDownload({
        id: "6f0c1a28-7d4f-4a7e-9a2b-1c2d3e4f5a6b",
        state: "done",
        contentPath: "/downloads/Second",
      });
      let hasTried = false;
      let seen: string | null = "not yet";
      const { worker, board, downloads } = aWorker({
        items: [
          aRequestItem({ state: "filing", downloadId: aSentDownload().id }),
          aRequestItem({
            id: "2d7b8c9e-1f2a-4b3c-8d4e-5f6a7b8c9d0e",
            state: "filing",
            downloadId: second.id,
          }),
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/First" }), second],
        filed: () => {
          hasTried = true;

          return Promise.reject(new Error("disk full"));
        },
      });
      const find = downloads.find.bind(downloads);

      downloads.find = (id) => {
        if (id === second.id && hasTried && seen === "not yet") {
          seen = board.stateOf(aSentDownload().id);
        }

        return find(id);
      };
      await worker.tick();

      expect(seen).toBeNull();
    });

    it("imports into the library chosen while the last one was being marked done", async () => {
      const into: string[] = [];
      const filed = vi.fn<typeof fileDownload>((request) => {
        into.push(request.libraryPath);

        return Promise.resolve({
          filed: new Map([["film", "/x"]]),
          missing: [],
          refused: new Map(),
        });
      });
      const { worker, downloads } = aWorker({ requests: [], items: [], sent: [BY_HAND], filed });
      const find = downloads.find.bind(downloads);
      const changing: Array<Promise<void>> = [];

      downloads.find = async (id) => {
        const found = await find(id);

        if (id === BY_HAND.id && filed.mock.calls.length === 1 && changing.length === 0) {
          changing.push(
            worker.fileNow(BY_HAND.id, { id: "other", path: "/media/Other" }).then(() => undefined),
          );
          await new Promise((resolve) => setTimeout(resolve, 20));
        }

        return found;
      };
      await worker.tick();
      await Promise.all(changing);

      expect((await find(BY_HAND.id))?.filedInto).toBeNull();

      await worker.tick();

      expect(into).toEqual(["/media/Films", "/media/Other"]);
    });

    it("tries a request’s download asked for only once in a pass", async () => {
      const filed = vi.fn<typeof fileDownload>(() => Promise.reject(new Error("disk full")));
      const { worker, items } = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed,
      });

      await worker.fileNow(aSentDownload().id, null);
      await worker.tick();

      expect(filed).toHaveBeenCalledTimes(1);
      expect((await theItem(items))?.attempts).toBe(1);
    });

    it("files the episodes a series download holds", async () => {
      const root = await mkdtemp(join(tmpdir(), "valence-by-hand-"));
      const filed = vi.fn<typeof fileDownload>(() =>
        Promise.resolve({ filed: new Map([["1x2", "/x"]]), missing: [], refused: new Map() }),
      );

      await writeFile(join(root, "Severance.S01E02.1080p.mkv"), "two");

      const { worker } = aWorker({
        requests: [],
        items: [],
        sent: [
          {
            ...BY_HAND,
            title: "Severance.S01E02.1080p.WEB-DL",
            libraryKind: "shows",
            libraryPath: "/media/Series",
            contentPath: join(root, "Severance.S01E02.1080p.mkv"),
          },
        ],
        filed,
      });

      await worker.tick();

      expect(filed.mock.calls[0]?.[1]).toEqual([
        {
          id: "1x2",
          season: 1,
          episode: 2,
          title: "",
          airDate: null,
          filePath: null,
          releaseTitle: "Severance.S01E02.1080p.WEB-DL",
        },
      ]);
    });
  });

  describe("saying what it did", () => {
    /**
     * What a harness said of its one request.
     */
    const linesOf = (said: ReturnType<typeof aWorker>["said"]) => said.map((line) => line.message);

    it("says what came out, what each search found, and what it chose", async () => {
      const { worker, said } = aWorker({ items: [aRequestItem({ state: "waiting" })] });

      await worker.tick();

      expect(linesOf(said)).toEqual([
        "It’s been released and is wanted.",
        `Searched for it: 2 found by 1 indexer, chose ${BLURAY}, the best of 2 matches.`,
      ]);
    });

    it("says when nothing found was for it, or none would do, and which indexers failed", async () => {
      const { worker, said } = aWorker({
        requests: [aMediaRequest({ aliases: ["Dune Part One"] })],
        found: (search) =>
          search.query === "Dune 2021"
            ? [aRelease("Heat.1995.1080p.BluRay.x264-GRP")]
            : [aRelease(BLURAY, { seeders: 0 })],
        reports: [
          {
            indexerId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
            indexerName: "Jackett",
            found: 1,
            tookMs: 10,
            problem: null,
            problemCode: null,
          },
          {
            indexerId: "0f8fad5b-d9cb-469f-a165-70867728950e",
            indexerName: "Slow Tracker",
            found: 0,
            tookMs: 30_000,
            problem: verbatimMessage("Timed out waiting to pass the site’s browser check"),
            problemCode: "CloudflareCheckFailed",
          },
        ],
      });

      await worker.tick();

      expect(linesOf(said)).toEqual([
        "Searched for it: 1 found by 2 indexers, the one result didn’t match.",
        "Slow Tracker failed: Timed out waiting to pass the site’s browser check.",
        `Searched for it as “Dune Part One”: 1 found by 2 indexers, 1 of them matched, but none were acceptable — the best, ${BLURAY}, was rejected because No one is seeding it.`,
        "Slow Tracker failed: Timed out waiting to pass the site’s browser check.",
      ]);
      expect(said.map((line) => line.problemCode)).toEqual([
        null,
        "CloudflareCheckFailed",
        null,
        "CloudflareCheckFailed",
      ]);
    });

    it("says when no indexer is switched on, and names the episode searched for", async () => {
      const { worker, said } = aWorker({
        requests: [SEVERANCE],
        items: [aRequestItem({ requestId: SEVERANCE.id, season: 1, episode: 2 })],
        found: () => [],
        reports: [],
      });

      await worker.tick();

      expect(linesOf(said)).toEqual([
        "Searched for S01E02: no indexer is turned on.",
        "Searched for season 1: no indexer is turned on.",
      ]);
    });

    it("says what became of a download, and why one could not be filed, once", async () => {
      const failing = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [
          aSentDownload({ state: "failed", problem: verbatimMessage("Gone"), problemCode: null }),
        ],
        found: () => [],
      });

      await failing.worker.tick();

      expect(linesOf(failing.said)[0]).toEqual(
        "Dune failed: Gone. It’s been blocklisted, and Valence is searching for the next best release.",
      );

      const filing = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done" })],
      });

      await filing.worker.tick();
      await filing.worker.tick();

      expect(linesOf(filing.said)).toEqual([
        "Couldn’t import Dune: qBittorrent hasn’t reported where it saved the download",
      ]);

      const filed = aWorker({
        items: [aRequestItem({ state: "filing", downloadId: aSentDownload().id })],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/Dune" })],
        filed: () =>
          Promise.resolve({
            filed: new Map([[aRequestItem().id, "/x"]]),
            missing: [],
            refused: new Map(),
          }),
      });

      await filed.worker.tick();

      expect(linesOf(filed.said)).toEqual(["Imported 1 from Dune into /media/Films/Dune (2021)."]);

      const gone = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        found: () => [],
      });

      await gone.worker.tick();

      expect(linesOf(gone.said)[0]).toEqual(
        "Its download was removed before it finished, so it’s wanted again.",
      );
    });

    it("says what it chose among the newest releases, and what was picked by hand", async () => {
      const feeds = aWorker({ items: [aRequestItem({ lastSearchedAt: AT.toISOString() })] });

      await feeds.worker.pollFeeds();

      expect(linesOf(feeds.said)).toEqual([
        `Among the newest releases, chose ${BLURAY}, the best of 2 matches.`,
      ]);

      const byHand = aWorker();

      await byHand.worker.pick(aMediaRequest().id, aRelease(BLURAY));

      expect(linesOf(byHand.said)).toEqual([`${BLURAY} was chosen manually.`]);
    });

    it("says when it chose a release it could not send", async () => {
      const { worker, said } = aWorker({
        refuseSend: verbatimMessage("No torrent client is set up"),
      });

      await worker.tick();

      expect(linesOf(said)[0]).toEqual(
        `Searched for it: 2 found by 1 indexer, chose ${BLURAY}, but couldn’t send it to the download client: No torrent client is set up.`,
      );
    });
  });

  describe("asking the indexers no more than it needs to", () => {
    it("reads no newest releases while nothing is wanted", async () => {
      const { worker, searched } = aWorker({ items: [aRequestItem({ state: "downloading" })] });

      await worker.pollFeeds();

      expect(searched).toEqual([]);
    });

    it("searches each episode by its own title alone, once a season pack is not found", async () => {
      const episodes = [1, 2].map((episode) =>
        aRequestItem({
          id: `e${episode.toString()}`,
          requestId: SEVERANCE.id,
          season: 1,
          episode,
          airDate: "2022-02-18",
        }),
      );
      const { worker, searched } = aWorker({
        requests: [{ ...SEVERANCE, aliases: ["Separation"] }],
        items: episodes,
        found: () => [],
      });

      await worker.tick();

      expect(searched.map(({ query, episode }) => [query, episode])).toEqual([
        ["Severance", undefined],
        ["Separation", undefined],
        ["Severance", 1],
        ["Severance", 2],
      ]);
    });
  });

  describe("by hand", () => {
    it("looks for a book of a series by its series too, and among audiobooks where one is wanted", async () => {
      const book = aMediaRequest({
        kind: "book",
        tmdbId: null,
        openLibraryId: 2,
        title: "The Second Step",
        artistName: "An Author",
        libraryId: "books",
        libraryPath: "/media/Books",
        bookFormats: ["ebook", "audiobook"],
        seriesRequestId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        narrations: [
          {
            asin: "B000000001",
            narrators: ["A Narrator"],
            runtimeMinutes: 1070,
            series: "A Long Road",
          },
        ],
      });
      const { worker, searched } = aWorker({
        requests: [book],
        items: [aRequestItem({ requestId: book.id, airDate: null, format: "audiobook" })],
        found: () => [],
      });

      await worker.releasesFor(book.id);

      expect(searched).toEqual([
        { query: "The Second Step An Author", mode: "book" },
        { query: "The Second Step An Author", mode: "search", categories: [3030] },
        { query: "A Long Road", mode: "book" },
        { query: "A Long Road", mode: "search", categories: [3030] },
      ]);
    });

    it("searches a film by its title and year, or by what was typed in place of that", async () => {
      const film = aMediaRequest();
      const { worker, searched } = aWorker({
        requests: [film],
        items: [aRequestItem({ requestId: film.id })],
        found: () => [],
      });

      await worker.releasesFor(film.id);
      await worker.releasesFor(film.id, null, null, "Dune Part One 2160p");

      expect(searched).toEqual([
        { query: "Dune 2021", mode: "movie", tmdbId: 438631 },
        { query: "Dune Part One 2160p", mode: "search" },
      ]);
    });

    it("lists the releases for a request, judged, with each indexer once", async () => {
      const { worker, searchedUrgently } = aWorker({
        requests: [SEVERANCE],
        items: [aRequestItem({ requestId: SEVERANCE.id, season: 1, episode: 1 })],
        found: () => [aRelease("Severance.S01E01.1080p.WEB-DL.x264-GRP")],
      });

      const outcome = await worker.releasesFor(SEVERANCE.id);

      expect(outcome?.releases.map((release) => release.title)).toEqual([
        "Severance.S01E01.1080p.WEB-DL.x264-GRP",
      ]);
      expect(outcome?.indexers).toMatchObject([{ found: 4 }]);
      expect(searchedUrgently.length).toBeGreaterThan(0);
      expect(searchedUrgently.every(Boolean)).toBe(true);
      expect(await worker.releasesFor("missing")).toBeNull();
    });

    it("keeps what an indexer said wrong beside the kind of problem it was, across searches", async () => {
      const jackett = (problem: Message | null, problemCode: ProblemCode | null) => [
        {
          indexerId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
          indexerName: "Jackett",
          found: 1,
          tookMs: 10,
          problem,
          problemCode,
        },
      ];
      const { worker } = aWorker({
        requests: [SEVERANCE],
        items: [aRequestItem({ requestId: SEVERANCE.id, season: 1, episode: 1 })],
        reportsInTurn: [
          jackett(
            verbatimMessage("Timed out waiting to pass the site’s browser check"),
            "CloudflareCheckFailed",
          ),
          jackett(null, null),
          jackett(
            verbatimMessage("The site’s Cloudflare refuses this address outright"),
            "CloudflareRefusesAddress",
          ),
        ],
      });

      const outcome = await worker.releasesFor(SEVERANCE.id);

      expect(outcome?.indexers).toMatchObject([
        {
          problem: "Timed out waiting to pass the site’s browser check",
          problemCode: "CloudflareCheckFailed",
        },
      ]);
    });

    it("lists the releases for a request not yet made, keeping nothing", async () => {
      const { worker, searched, requests } = aWorker({
        requests: [],
        items: [],
        found: () => [aRelease("Severance.S01E01.1080p.WEB-DL.x264-GRP")],
      });

      const outcome = await worker.releasesForDraft({
        kind: "series",
        tmdbId: 95396,
        libraryId: "series",
        libraryPath: "/media/Series",
        requestedBy: { id: "someone", name: "Someone" },
        isApproved: true,
        catalogue: {
          title: "Severance",
          year: 2022,
          episodes: [{ season: 1, episode: 1, title: "", airDate: "2022-02-18" }],
        },
      });

      expect(outcome.releases.map((release) => release.title)).toEqual([
        "Severance.S01E01.1080p.WEB-DL.x264-GRP",
      ]);
      expect(outcome.pickedId).toBe("Severance.S01E01.1080p.WEB-DL.x264-GRP");
      expect(searched.map((search) => search.season)).toEqual([undefined, 1]);
      expect(await requests.list()).toEqual([]);
    });

    it("searches by hand with a title no indexer reads as leaving words out", async () => {
      const { worker, searched } = aWorker({ requests: [], items: [], found: () => [] });

      await worker.releasesForDraft({
        kind: "series",
        tmdbId: 65942,
        libraryId: "series",
        libraryPath: "/media/Series",
        requestedBy: { id: "someone", name: "Someone" },
        isApproved: true,
        catalogue: {
          title: "Re:ZERO -Starting Life in Another World-",
          year: 2016,
          episodes: [{ season: 1, episode: 1, title: "", airDate: "2016-04-04" }],
        },
      });

      expect(new Set(searched.map((search) => search.query))).toEqual(
        new Set(["Re:ZERO Starting Life in Another World"]),
      );
    });

    it("takes the downloads a request had not finished filing out of their client, files and all", async () => {
      const { worker, remove } = aWorker({
        items: [
          aRequestItem({ id: "a", state: "downloading", downloadId: aSentDownload().id }),
          aRequestItem({ id: "b", state: "downloading", downloadId: aSentDownload().id }),
          aRequestItem({
            id: "c",
            state: "filed",
            downloadId: "3f2504e0-4f89-41d3-9a0c-000000000009",
          }),
        ],
      });

      const unfinished = await worker.unfinishedDownloadsOf(aMediaRequest().id);

      expect(unfinished).toEqual([aSentDownload().id]);
      expect(await worker.unfinishedDownloadsOf("someone-else")).toEqual([]);
      expect(await worker.dropDownloads(unfinished)).toBe(1);
      expect(remove).toHaveBeenCalledTimes(1);
      expect(remove).toHaveBeenCalledWith(aSentDownload().id, true);
    });

    it("blocks the release of a download removed by hand for the request it was fetched for", async () => {
      const { worker, blocked } = aWorker({
        items: [aRequestItem({ state: "downloading", downloadId: aSentDownload().id })],
        sent: [aSentDownload()],
      });

      expect(await worker.blockDownload(aSentDownload().id)).toBe(1);
      expect(await blocked.list()).toMatchObject([
        { requestId: aMediaRequest().id, title: aSentDownload().title },
      ]);
      expect(await worker.blockDownload("fetched-for-nobody")).toBe(0);
    });

    it("sends nothing for a request cancelled or declined while it was searched for", async () => {
      const held: { harness: ReturnType<typeof aWorker> | null } = { harness: null };
      const harness = aWorker({
        profiles: [
          aProfile({
            qualities: ["bluray-1080p", "webdl-1080p", "bluray-720p", "webdl-720p"],
            libraryIds: ["films"],
          }),
        ],
        items: [aRequestItem({ state: "waiting" })],
        found: () => {
          void held.harness?.requests.update(aMediaRequest().id, { approval: "refused" });

          return [aRelease(WEB), aRelease(BLURAY)];
        },
      });

      held.harness = harness;

      await harness.worker.tick();

      expect(harness.send).not.toHaveBeenCalled();
    });

    it("sends the release an admin picked, whatever it is called", async () => {
      const { worker, send, items } = aWorker();

      const picked = await worker.pick(
        aMediaRequest().id,
        aRelease("Dune.Part.One.2021.2160p.WEB-DL.x265-GRP"),
      );

      expect(picked).toMatchObject({ state: "downloading" });
      expect(send).toHaveBeenCalled();
      expect((await theItem(items))?.isPickedByHand).toBe(true);
      expect(await worker.pick("missing", aRelease(WEB))).toBeNull();
    });

    it("says why a pick cannot be sent", async () => {
      const busy = aWorker({ items: [aRequestItem({ state: "filing" })] });

      expect(await busy.worker.pick(aMediaRequest().id, aRelease(WEB))).toEqual({
        refused: "The film is already downloading",
      });

      const refused = aWorker({ refuseSend: verbatimMessage("No torrent client is set up") });

      expect(await refused.worker.pick(aMediaRequest().id, aRelease(WEB))).toEqual({
        refused: "No torrent client is set up",
      });

      const series = aWorker({
        requests: [SEVERANCE],
        items: [aRequestItem({ requestId: SEVERANCE.id, season: 1, episode: 1 })],
      });

      expect(await series.worker.pick(SEVERANCE.id, aRelease("Severance.S02E01.WEB"))).toEqual({
        refused: "That release doesn’t contain any episode this request is waiting for",
      });
    });
  });

  describe("picking by hand in place of a download", () => {
    const OLD = aSentDownload({ id: "d-old", title: "Dune.2021.720p.HDTV-GRP" });

    it("stops what is downloading, blocks it by name and hash, and sends the pick", async () => {
      const { worker, remove, blocked, items, said } = aWorker({
        items: [
          aRequestItem({ state: "downloading", downloadId: OLD.id, releaseTitle: OLD.title }),
        ],
        sent: [OLD],
      });

      expect(await worker.pick(aMediaRequest().id, aRelease(WEB))).toMatchObject({
        items: [{ state: "downloading", releaseTitle: WEB }],
      });
      expect(remove).toHaveBeenCalledWith(OLD.id, true);
      const [block] = await blocked.list();

      expect(block).toMatchObject({ title: OLD.title, infoHash: OLD.remoteId });
      expect(block?.reason.message).toContain(WEB);
      expect(await theItem(items)).toMatchObject({ isPickedByHand: true });
      expect(said.some((line) => line.message.message.startsWith("Stopped"))).toBe(true);
    });

    it("is not refused while the request is only searching", async () => {
      const { worker, send } = aWorker({ items: [aRequestItem({ state: "searching" })] });

      await worker.pick(aMediaRequest().id, aRelease(WEB));

      expect(send).toHaveBeenCalledWith(expect.objectContaining({ title: WEB }));
    });

    it("approves a request still waiting on approval, so what is picked is filed", async () => {
      const { worker, requests } = aWorker({
        requests: [aMediaRequest({ approval: "awaiting" })],
      });

      await worker.pick(aMediaRequest().id, aRelease(WEB));

      expect(await requests.find(aMediaRequest().id)).toMatchObject({ approval: "approved" });
    });

    it("never upgrades what was picked by hand", async () => {
      const { worker, searched } = aWorker({
        items: [
          aRequestItem({
            state: "available",
            filePath: "/media/Films/Dune (2021)/Dune (2021).mkv",
            releaseTitle: WEB,
            filedTitle: WEB,
            score: 2100,
            isPickedByHand: true,
          }),
        ],
        profiles: [
          aProfile({
            isUpgrading: true,
            libraryIds: ["films"],
            qualities: ["bluray-1080p", "webdl-1080p", "bluray-720p", "webdl-720p"],
            cutoff: "bluray-1080p",
          }),
        ],
      });

      await worker.searchMissing();

      expect(searched).toEqual([]);
    });
  });

  describe("stopping a download", () => {
    const OLD = aSentDownload({ id: "d-old", title: "Dune.2021.720p.HDTV-GRP" });
    const DOWNLOADING = aRequestItem({
      state: "downloading",
      downloadId: OLD.id,
      releaseTitle: OLD.title,
      lastSearchedAt: "2026-09-18T00:00:00.000Z",
    });

    it("blocks it and looks for another release straight away", async () => {
      const { worker, remove, blocked, items } = aWorker({ items: [DOWNLOADING], sent: [OLD] });

      await worker.stopDownload(aMediaRequest().id, OLD.id, {
        next: "another",
        isDeletingFiles: true,
      });

      expect(remove).toHaveBeenCalledWith(OLD.id, true);
      expect(await blocked.list()).toMatchObject([{ title: OLD.title }]);
      expect(await theItem(items)).toMatchObject({ state: "wanted", lastSearchedAt: null });
    });

    it("blocks it and waits for a release picked by hand", async () => {
      const { worker, items } = aWorker({ items: [DOWNLOADING], sent: [OLD] });

      await worker.stopDownload(aMediaRequest().id, OLD.id, {
        next: "byHand",
        isDeletingFiles: false,
      });

      expect(await theItem(items)).toMatchObject({
        state: "wanted",
        lastSearchedAt: AT.toISOString(),
        isFollowed: true,
      });
    });

    it("stops getting what it was for, keeping its files, without blocking it", async () => {
      const { worker, remove, blocked, items } = aWorker({ items: [DOWNLOADING], sent: [OLD] });

      await worker.stopDownload(aMediaRequest().id, OLD.id, {
        next: "nothing",
        isDeletingFiles: false,
      });

      expect(remove).toHaveBeenCalledWith(OLD.id, false);
      expect(await blocked.list()).toEqual([]);
      expect(await theItem(items)).toMatchObject({ state: "wanted", isFollowed: false });
    });

    it("says nothing of a download the request does not have", async () => {
      const { worker } = aWorker({ items: [DOWNLOADING], sent: [OLD] });

      expect(
        await worker.stopDownload(aMediaRequest().id, "elsewhere", {
          next: "another",
          isDeletingFiles: true,
        }),
      ).toBeNull();
    });
  });

  describe("following", () => {
    it("searches for nothing that is not followed", async () => {
      const { worker, searched } = aWorker({
        items: [aRequestItem({ state: "wanted", isFollowed: false })],
      });

      await worker.tick();
      await worker.searchMissing();

      expect(searched).toEqual([]);
    });
  });

  describe("deleting what was filed", () => {
    it("deletes the files a request filed and says the folders they were in", async () => {
      const folder = await mkdtemp(join(tmpdir(), "valence-filed-"));
      const path = join(folder, "Dune (2021).mkv");

      await writeFile(path, "video");

      const { worker } = aWorker({ items: [aRequestItem({ state: "available", filePath: path })] });

      expect(await worker.deleteFiled(aMediaRequest().id)).toEqual([folder]);
      await expect(readFile(path)).rejects.toThrow();
    });
  });

  describe("handing off", () => {
    const HANDED_OFF = aMediaRequest({
      handOff: {
        appId: "3f0e8a52-7b1c-4d2e-9f3a-5b6c7d8e9f01",
        rootFolderPath: "/movies",
        qualityProfileId: 4,
        metadataProfileId: null,
        searchesOnAdd: true,
      },
    });

    it("never searches for, sends or follows a request handed to a connected app, and runs the hand-off", async () => {
      const step = vi.fn(() => Promise.resolve());
      const { worker, searched, send, items } = aWorker({
        requests: [HANDED_OFF],
        items: [aRequestItem({ state: "downloading" })],
        handOff: { step },
      });

      await worker.tick();

      expect(step).toHaveBeenCalledTimes(1);
      expect(searched).toEqual([]);
      expect(send).not.toHaveBeenCalled();
      expect(await theItem(items)).toMatchObject({ state: "downloading" });
    });

    it("will not take a release picked by hand for one", async () => {
      const { worker, send } = aWorker({ requests: [HANDED_OFF] });

      expect(await worker.pick(HANDED_OFF.id, aRelease(WEB))).toEqual({
        refused: "This request is sent to a connected app, which chooses its own releases.",
      });
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe("while the indexers are still answering", () => {
    const OTHER = aMediaRequest({ id: "6f1e2d3c-4b5a-4968-8776-655443322110", title: "Arrival" });
    const OTHER_WANTED = aRequestItem({
      id: "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
      requestId: OTHER.id,
      title: "Arrival",
    });

    /**
     * Indexers that answer only once told to.
     */
    const heldIndexers = () => {
      const held: { answer: () => void } = { answer: () => undefined };
      const answering = new Promise<void>((resolve) => {
        held.answer = resolve;
      });

      return { held, answering };
    };

    it("stops a download without waiting for a search for another request", async () => {
      const OLD = aSentDownload({ id: "d-old", title: "Dune.2021.720p.HDTV-GRP" });
      const { held, answering } = heldIndexers();
      const { worker, remove, searched, items } = aWorker({
        requests: [aMediaRequest(), OTHER],
        items: [
          aRequestItem({ state: "downloading", downloadId: OLD.id, releaseTitle: OLD.title }),
          OTHER_WANTED,
        ],
        sent: [OLD],
        answering,
      });

      const sweep = worker.searchMissing();

      await vi.waitFor(() => {
        expect(searched).toHaveLength(1);
      });
      await worker.stopDownload(aMediaRequest().id, OLD.id, {
        next: "byHand",
        isDeletingFiles: true,
      });

      expect(remove).toHaveBeenCalledWith(OLD.id, true);
      expect(await items.find(aRequestItem().id)).toMatchObject({ state: "wanted" });

      held.answer();
      await sweep;
    });

    it("takes a pick for a request being searched for, and sends nothing more for it", async () => {
      const { held, answering } = heldIndexers();
      const { worker, send, searched, items } = aWorker({ answering });

      const sweep = worker.searchMissing();

      await vi.waitFor(() => {
        expect(searched).toHaveLength(1);
      });

      expect(await worker.pick(aMediaRequest().id, aRelease(WEB))).toMatchObject({
        state: "downloading",
      });

      held.answer();
      await sweep;

      expect(send).toHaveBeenCalledTimes(1);
      expect(await theItem(items)).toMatchObject({ state: "downloading", releaseTitle: WEB });
    });

    it("files a finished download without waiting for a search", async () => {
      const { held, answering } = heldIndexers();
      const { worker, searched, filed, scheduled } = aWorker({
        requests: [aMediaRequest(), OTHER],
        items: [
          aRequestItem({ state: "downloading", downloadId: aSentDownload().id }),
          OTHER_WANTED,
        ],
        sent: [aSentDownload({ state: "done", contentPath: "/downloads/valence-films/Dune" })],
        answering,
      });

      const sweep = worker.searchMissing();

      await vi.waitFor(() => {
        expect(searched).toHaveLength(1);
      });
      await worker.start();
      scheduled[0]?.run();
      await vi.waitFor(() => {
        expect(filed).toHaveBeenCalled();
      });

      worker.stop();
      held.answer();
      await sweep;
    });

    it("searches for a new request between the requests a sweep searches again", async () => {
      const NEW = aMediaRequest({ id: "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a", title: "Heat" });
      const { held, answering } = heldIndexers();
      const harness = aWorker({
        requests: [aMediaRequest(), OTHER],
        items: [
          aRequestItem({ lastSearchedAt: AT.toISOString() }),
          { ...OTHER_WANTED, lastSearchedAt: AT.toISOString() },
        ],
        answering,
      });

      const sweep = harness.worker.searchMissing();

      await vi.waitFor(() => {
        expect(harness.searched).toHaveLength(1);
      });
      await harness.requests.insert(NEW);
      await harness.items.insert(
        aRequestItem({ id: "e1d2c3b4-a5f6-4e7d-8c9b-0a1f2e3d4c5b", requestId: NEW.id }),
      );

      const searchedNew = harness.worker.tick();

      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
      held.answer();
      await Promise.all([sweep, searchedNew]);

      expect(harness.searched.map((search) => search.query)).toEqual([
        "Dune 2021",
        "Heat 2021",
        "Arrival 2021",
      ]);
    });
  });

  describe("running", () => {
    it("picks up where it stopped, and keeps to its schedule until stopped", async () => {
      const { worker, items, scheduled } = aWorker({
        items: [aRequestItem({ state: "searching", lastSearchedAt: AT.toISOString() })],
        found: () => [],
      });

      await worker.start();

      expect((await theItem(items))?.lastSearchedAt).toBeNull();
      expect(scheduled.map((entry) => entry.afterMs)).toEqual([0, 120_000, 900_000]);

      worker.nudge();
      worker.nudge();

      expect(scheduled).toHaveLength(4);

      worker.stop();

      expect(scheduled).toEqual([]);
    });

    it("runs again once each round is done", async () => {
      const { worker, scheduled } = aWorker({ found: () => [] });

      await worker.start();
      scheduled[0]?.run();
      await worker.tick();
      await vi.waitFor(() => {
        expect(scheduled.map((entry) => entry.afterMs)).toContain(30_000);
      });

      worker.stop();
    });
  });
});
