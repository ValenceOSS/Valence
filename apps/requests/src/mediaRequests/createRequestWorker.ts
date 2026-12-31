import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { MINUTE_MS } from "@ValenceCore/tokens/MINUTE_MS";
import { isAskingNarration } from "@ValenceContracts/functions/isAskingNarration";
import { toReasonsMessage } from "@ValenceI18n/toReasonsMessage";
import { toMessage } from "@ValenceI18n/toMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { t } from "@ValenceI18n/t";
import { basename, dirname, extname } from "node:path";
import { randomUUID } from "node:crypto";
import { askWhichEpisode } from "@ValenceRequests/mediaRequests/askWhichEpisode";
import { awaitsADub } from "@ValenceRequests/mediaRequests/awaitsADub";
import { AnimeAnswerSchema } from "@ValenceContracts/schemas/Anime";
import type { AnimeAnswer, AnimeFacts, AnimeNumbering } from "@ValenceContracts/schemas/Anime";
import type { JudgedForRequest } from "@ValenceRequests/mediaRequests/judgeForRequest";
import { isBookRequest } from "@ValenceContracts/functions/isBookRequest";
import { blockHasLapsed } from "@ValenceRequests/mediaRequests/blockHasLapsed";
import { PASSING_PROBLEMS } from "@ValenceRequests/mediaRequests/PASSING_PROBLEMS";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { MUSIC_SOURCES_DEFAULTS } from "@ValenceContracts/schemas/MusicSources";
import type { MusicSources } from "@ValenceContracts/schemas/MusicSources";
import { GIVE_UP_DEFAULTS } from "@ValenceContracts/schemas/GiveUpRules";
import { rulesOfClient } from "@ValenceRequests/downloads/rulesOfClient";
import { QualityProfileDraftSchema } from "@ValenceContracts/schemas/QualityProfile";
import { fileAlbum } from "@ValenceRequests/mediaRequests/fileAlbum";
import { measureListening } from "@ValenceRequests/mediaRequests/measureListening";
import { isIncompleteAlbum } from "@ValenceRequests/mediaRequests/isIncompleteAlbum";
import { partsInDownload } from "@ValenceRequests/mediaRequests/partsInDownload";
import { fileBook } from "@ValenceRequests/mediaRequests/fileBook";
import { deleteFiledPath } from "@ValenceRequests/mediaRequests/deleteFiledPath";
import { keepingSharedFiles } from "@ValenceRequests/mediaRequests/keepingSharedFiles";
import { fileDownload } from "@ValenceRequests/mediaRequests/fileDownload";
import { NotAllowedThere } from "@ValenceRequests/mediaRequests/NotAllowedThere";
import { judgeForRequest } from "@ValenceRequests/mediaRequests/judgeForRequest";
import { hashOfDownload } from "@ValenceRequests/mediaRequests/hashOfDownload";
import { episodesOfVideo } from "@ValenceRequests/mediaRequests/episodesOfVideo";
import { isMissingFrom } from "@ValenceRequests/mediaRequests/isMissingFrom";
import { NOTHING_JUDGED } from "@ValenceRequests/downloads/NOTHING_JUDGED";
import type { FilesJudged } from "@ValenceRequests/downloads/FilesJudged";
import type { ReleaseIdentity } from "@ValenceRequests/mediaRequests/ReleaseIdentity";
import { libraryFolderOf } from "@ValenceRequests/mediaRequests/libraryFolderOf";
import { mapClientPath } from "@ValenceRequests/mediaRequests/mapClientPath";
import { planSearches } from "@ValenceRequests/mediaRequests/planSearches";
import { seriesOfBook } from "@ValenceRequests/mediaRequests/seriesOfBook";
import { isSameBook } from "@ValenceRequests/mediaRequests/isSameBook";
import { BOOK_CATEGORIES } from "@ValenceCore/releases/BOOK_CATEGORIES";
import { planAnimeSearches } from "@ValenceRequests/mediaRequests/planAnimeSearches";
import { isItemInScope } from "@ValenceRequests/mediaRequests/isItemInScope";
import type { PlannedSearch } from "@ValenceRequests/mediaRequests/planSearches";
import { queryTitleOf } from "@ValenceRequests/mediaRequests/queryTitleOf";
import { searchTitleOf } from "@ValenceRequests/mediaRequests/searchTitleOf";
import { indexersFor } from "@ValenceRequests/mediaRequests/indexersFor";
import { chooseProfile } from "@ValenceRequests/mediaRequests/chooseProfile";
import { itemFromDraft } from "@ValenceRequests/mediaRequests/itemFromDraft";
import { recordFromDraft } from "@ValenceRequests/mediaRequests/recordFromDraft";
import { syncItems } from "@ValenceRequests/mediaRequests/syncItems";
import { MediaRequestDraftSchema } from "@ValenceContracts/schemas/MediaRequest";
import { tracksBesideSong } from "@ValenceRequests/mediaRequests/tracksBesideSong";
import { isTheAlbum } from "@ValenceRequests/mediaRequests/isTheAlbum";
import { libraryKindOf } from "@ValenceContracts/functions/libraryKindOf";
import { episodesInDownload } from "@ValenceRequests/mediaRequests/episodesInDownload";
import { parseReleaseName } from "@ValenceCore/releases/parseReleaseName";
import { showMediaRequest } from "@ValenceRequests/mediaRequests/showMediaRequest";
import { releaseNameOf } from "@ValenceRequests/mediaRequests/releaseNameOf";
import { wantsUpgrade } from "@ValenceRequests/mediaRequests/wantsUpgrade";
import { waitThenRun } from "@ValenceRequests/timing/waitThenRun";
import { createTurns } from "@ValenceRequests/timing/createTurns";
import { downloadFacts } from "@ValenceRequests/mediaRequests/downloadFacts";
import { judgeDownload } from "@ValenceRequests/downloads/judgeDownload";
import type { GiveUpRules } from "@ValenceContracts/schemas/GiveUpRules";
import type { ProblemCode } from "@ValenceContracts/schemas/ProblemCode";
import type { QueuedDownloadState } from "@ValenceContracts/schemas/DownloadQueue";
import { findDownloadedFiles } from "@ValenceRequests/mediaRequests/findDownloadedFiles";
import { findUnwrittenStretch } from "@ValenceRequests/mediaRequests/findUnwrittenStretch";
import type {
  IndexerSearchReport,
  Release,
  ReleaseProtocol,
  ReleaseSearch,
  ReleaseSearchOutcome,
} from "@ValenceContracts/schemas/Indexer";
import { protocolOfClient } from "@ValenceContracts/functions/protocolOfClient";
import { keepsItsFiles } from "@ValenceRequests/downloads/keepsItsFiles";
import type {
  BookFormat,
  DownloadStopNext,
  MediaRequest,
  MediaRequestDraft,
  MissingSearch,
  SearchScope,
} from "@ValenceContracts/schemas/MediaRequest";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import type { ProbeClient } from "@ValenceRequests/media/createProbeClient";
import { whatTheFilesSay } from "@ValenceRequests/profiles/whatTheFilesSay";
import { judgeRelease } from "@ValenceRequests/profiles/judgeRelease";
import { qualityRefusedBy } from "@ValenceRequests/profiles/qualityRefusedBy";
import { QUALITY_LABELS } from "@ValenceRequests/profiles/QUALITY_LABELS";
import type { ParsedRelease } from "@ValenceContracts/schemas/ParsedRelease";
import type { QualityProfile } from "@ValenceContracts/schemas/QualityProfile";
import type { DownloadClientService } from "@ValenceRequests/downloads/createDownloadClientService";
import type { DownloadQueueService } from "@ValenceRequests/downloads/createDownloadQueue";
import type {
  SentDownloadRecord,
  SentDownloadStore,
} from "@ValenceRequests/downloads/SentDownloadRecord";
import type { FilingBoard } from "@ValenceRequests/downloads/FilingBoard";
import { createFilingBoard } from "@ValenceRequests/downloads/createFilingBoard";
import { placing } from "@ValenceRequests/mediaRequests/placing";
import type { EventStore } from "@ValenceRequests/events/EventStore";
import type { IndexerService } from "@ValenceRequests/indexers/createIndexerService";
import type {
  BlockedReleaseRecord,
  BlockedReleaseStore,
} from "@ValenceRequests/mediaRequests/BlockedReleaseRecord";
import type { ShelvedBook } from "@ValenceRequests/mediaRequests/fileBook";
import type {
  MediaRequestRecord,
  MediaRequestStore,
} from "@ValenceRequests/mediaRequests/MediaRequestRecord";
import type {
  RequestItemRecord,
  RequestItemStore,
} from "@ValenceRequests/mediaRequests/RequestItemRecord";
import type { ProfileService } from "@ValenceRequests/profiles/createProfileService";
import type { RequestLogStore } from "@ValenceRequests/mediaRequests/RequestLogStore";
import type { RequestSearching } from "@ValenceContracts/schemas/RequestNow";
import type { Schedule } from "@ValenceRequests/timing/Schedule";

type CreateRequestWorkerOptions = {
  requests: MediaRequestStore;
  items: RequestItemStore;
  blocked: BlockedReleaseStore;
  downloads: Pick<SentDownloadStore, "find" | "list" | "update">;
  clients: Pick<DownloadClientService, "records">;
  queue: Pick<DownloadQueueService, "send" | "remove" | "recheck" | "layoutOf">;
  indexers: Pick<IndexerService, "search" | "list">;
  profiles: Pick<ProfileService, "list">;
  events: EventStore;
  log: RequestLogStore;
  file?: typeof fileDownload;
  probe?: ProbeClient;
  fileMusic?: typeof fileAlbum;
  fileBooks?: typeof fileBook;
  measure?: typeof measureListening;
  readParts?: typeof partsInDownload;
  now?: () => Date;
  schedule?: Schedule;
  tickEveryMs?: number;
  board?: FilingBoard;
  missingEveryMs?: number;
  firstMissingAfterMs?: number;
  feedsEveryMs?: number;
  giveUpRules?: () => Promise<GiveUpRules>;
  musicSources?: () => Promise<MusicSources>;
  settlesForMs?: number;
  print?: (line: string) => void;
  handOff?: { step: () => Promise<void> };
};

type Found = { request: MediaRequestRecord; items: RequestItemRecord[] };

const NOTHING_REFUSED: ReadonlyMap<string, Message> = new Map();

const NO_TRACKS: ReadonlyMap<string, number> = new Map();

const UNABRIDGED_SHARE = 0.8;

/**
 * A listening time as a person reads it, in hours and minutes.
 *
 * @param minutes - The minutes.
 * @returns The words.
 */
const listeningTime = (minutes: number): Message => {
  const rounded = Math.round(minutes);

  return toMessage("screens.requests.describeDownloadCost.hoursHMinutesMin", {
    hours: Math.floor(rounded / 60).toString(),
    minutes: (rounded % 60).toString(),
  });
};

/**
 * How long the whole of an audiobook lasts, from the narration it is fetched in, or the only one
 * the book has; nothing for an ebook, or where nothing says.
 *
 * @param request - The book's request, with its narrations.
 * @param item - The audiobook.
 * @returns The minutes, or null.
 */
const fullListeningOf = (
  request: Pick<MediaRequestRecord, "narrations">,
  item: Pick<RequestItemRecord, "format" | "narration">,
): number | null => {
  const narrations = request.narrations ?? [];
  const narration =
    item.narration === null || item.narration === undefined
      ? narrations.length === 1
        ? narrations[0]
        : undefined
      : narrations.find((one) => one.asin === item.narration);

  return item.format === "audiobook" ? (narration?.runtimeMinutes ?? null) : null;
};

const TICK_EVERY_MS = 30_000;

const MISSING_EVERY_MS = 6 * 60 * 60 * 1000;

const FIRST_MISSING_AFTER_MS = 2 * 60 * 1000;

const FEEDS_EVERY_MS = 15 * 60 * 1000;

const SETTLES_FOR_MS = 15 * 60 * 1000;

const NUDGE_AFTER_MS = 1000;

const STILL_FETCHING: readonly QueuedDownloadState[] = [
  "queued",
  "metadata",
  "downloading",
  "stalled",
  "paused",
  "processing",
];

const MOST_FILING_ATTEMPTS = 5;

const MOST_AWAY_TRIES = 5;

/**
 * The releases a film or episode is missing from, with one more, each once.
 *
 * @param item - The film or episode.
 * @param release - The release it turned out not to be in.
 * @returns The releases it is missing from.
 */
const missingFromToo = (
  item: Pick<RequestItemRecord, "missingFrom">,
  release: ReleaseIdentity,
): ReleaseIdentity[] => [
  ...(item.missingFrom ?? []).filter(
    (one) => one.title.toLowerCase() !== release.title.toLowerCase(),
  ),
  release,
];

const MOST_ALIASES_SEARCHED = 2;

const MOST_SEARCHED_BY_HAND = 12;

const BATCH_SHARE = 2 / 3;

const NOTHING_FOUND = toMessage(
  "requests.mediaRequests.requestWorker.nothingAcceptableHasBeenFoundYet",
);

const SEARCH_STOPPED = toMessage("requests.mediaRequests.requestWorker.theSearchWasStopped");

const DEFAULT_PROFILES: Record<QualityProfile["kind"], QualityProfile> = {
  video: {
    ...QualityProfileDraftSchema.parse({ name: t("common.default"), kind: "video" }),
    id: "00000000-0000-4000-8000-000000000000",
    position: 0,
    createdAt: "1970-01-01T00:00:00.000Z",
    updatedAt: "1970-01-01T00:00:00.000Z",
  },
  music: {
    ...QualityProfileDraftSchema.parse({ name: t("common.default"), kind: "music" }),
    id: "00000000-0000-4000-8000-000000000001",
    position: 0,
    createdAt: "1970-01-01T00:00:00.000Z",
    updatedAt: "1970-01-01T00:00:00.000Z",
  },
};

const BOOK_PROFILE: QualityProfile = {
  ...QualityProfileDraftSchema.parse({ name: t("common.books"), kind: "video", sizes: [] }),
  id: "00000000-0000-4000-8000-000000000002",
  position: 0,
  createdAt: "1970-01-01T00:00:00.000Z",
  updatedAt: "1970-01-01T00:00:00.000Z",
};

/**
 * Says why a finished download could not be filed, and whether it counts as a try. Most often this
 * service does not see the download where its client says it put it, which a folder set on the
 * client puts right, or may not write where it belongs, which PUID and PGID put right — so neither
 * is held against the download, which is filed once the setting is fixed.
 *
 * @param error - What was thrown, where it was an error.
 * @param path - Where the download was looked for.
 * @param clientName - The client that downloaded it.
 * @returns The reason, in words, and whether it counts.
 */
const whyNotFiled = (
  error: Error | null,
  path: string,
  clientName: string,
): { problem: Message; problemCode: ProblemCode | null; isATry: boolean } => {
  if (error instanceof NotAllowedThere) {
    return { problem: error.translatable, problemCode: "MayNotWriteToLibrary", isATry: false };
  }

  if (error !== null && "code" in error && error.code === "EACCES") {
    return {
      problem: toMessage("requests.mediaRequests.requestWorker.theRequestsServiceMayNotWrite", {
        message: error.message,
      }),
      problemCode: "MayNotWriteToLibrary",
      isATry: false,
    };
  }

  return error !== null && "code" in error && error.code === "ENOENT"
    ? {
        problem: toMessage(
          "requests.mediaRequests.requestWorker.valenceCannotSeePathWhereClientName",
          {
            path,
            clientName,
          },
        ),
        problemCode: "CannotSeeDownload",
        isATry: false,
      }
    : {
        problem: toMessage("requests.mediaRequests.couldNotBeFiled", {
          reason:
            error === null ? toMessage("common.noReasonGiven") : verbatimMessage(error.message),
        }),
        problemCode: null,
        isATry: true,
      };
};

/**
 * Whether a finished download somebody sent by hand is due to be filed: it has a library to go
 * into, it has not been filed yet, it has tries left, and no request has claimed it.
 *
 * @param download - The download.
 * @param claimed - The downloads requests have claimed.
 * @returns Whether to file it.
 */
const isFileableByHand = (download: SentDownloadRecord, claimed: ReadonlySet<string>): boolean =>
  download.state === "done" &&
  download.libraryId !== null &&
  download.libraryPath !== null &&
  download.filedInto === null &&
  download.filingAttempts < MOST_FILING_ATTEMPTS &&
  !claimed.has(download.id);

/**
 * A request's films or episodes in one state, by the download each belongs to.
 *
 * @param all - The films or episodes.
 * @param state - The state.
 * @returns Them, by download.
 */
const groupedByDownload = (
  all: readonly RequestItemRecord[],
  state: RequestItemRecord["state"],
): Map<string | null, RequestItemRecord[]> => {
  const grouped = new Map<string | null, RequestItemRecord[]>();

  for (const item of all.filter((one) => one.state === state)) {
    grouped.set(item.downloadId, [...(grouped.get(item.downloadId) ?? []), item]);
  }

  return grouped;
};

/**
 * Fetches what is requested, from the moment a request is approved to the moment it is in the
 * library, keeping every step in the database so a restart halfway through carries on where it
 * stopped.
 *
 * Every half a minute it lets go of what has come out, searches for anything wanted that has not
 * been searched for, follows what is downloading, and files what has finished. Every few hours it
 * searches again for everything still wanted, and for anything its profile would still upgrade —
 * the search for what is missing, which also catches what came out while the service was down —
 * and every quarter of an hour it reads the newest releases on every indexer for any of those, and
 * for any episode still waiting for its air date, as Sonarr's RSS sync takes one: a streamer can put
 * a whole season out while the catalogue lists it as airing weekly.
 *
 * A download that fails, or stalls for hours, blocklists its release for that request and the next
 * best is looked for at once. Filing that fails is tried again a few times before the film or
 * episode is marked failed for an admin to look at.
 *
 * A request whose release is to be picked by hand is never searched for by itself, only followed
 * and filed once one is picked.
 *
 * A release sent by hand for a library of films or series is filed too once it has finished,
 * named from what the release's own name says it is.
 *
 * A request whose library hands it to a connected app is left to that app entirely: it is never
 * searched for, sent or filed here, and the hand-off follows it with every round instead.
 *
 * @param requests - Where requests are kept.
 * @param items - Where what each waits for is kept.
 * @param blocked - Releases that failed a request before.
 * @param downloads - What was sent to download clients.
 * @param clients - The download clients.
 * @param queue - The download queue, to send to and take out of.
 * @param indexers - The indexers, to search.
 * @param profiles - The quality profiles, one of which a request or its library may name.
 * @param events - Where events wait for the server.
 * @param log - Where what each request did is kept, for whoever wants to see why.
 * @param file - How a finished download is filed.
 * @param fileMusic - How a finished download of music is filed.
 * @param fileBooks - How a finished download of a book or an audiobook is filed.
 * @param measure - How long an audiobook download lasts, to tell an abridged one from the book.
 * @param now - The clock.
 * @param schedule - How to wait.
 * @param tickEveryMs - How often to move everything along.
 * @param board - Which finished downloads are being imported, or lined up to be, for the queue to
 *   say, and which somebody asked to import now.
 * @param missingEveryMs - How often to search for everything missing.
 * @param firstMissingAfterMs - How long after starting to search for everything missing first.
 * @param feedsEveryMs - How often to read the indexers' newest releases.
 * @param giveUpRules - When a download is given up on and the next best release tried, for a
 *   client that does not say for itself.
 * @param musicSources - The order the kinds of source are searched in for a song and for an album.
 * @param settlesForMs - How long a download runs before it is judged on how fast it is going.
 * @param print - Where to write what happened.
 * @param handOff - What follows the requests handed to connected apps, run with every round.
 * @returns The worker.
 */
const createRequestWorker = ({
  requests,
  items,
  blocked,
  downloads,
  clients,
  queue,
  indexers,
  profiles,
  events,
  log,
  file = fileDownload,
  probe = () => Promise.resolve(null),
  fileMusic = fileAlbum,
  fileBooks = fileBook,
  measure = measureListening,
  readParts = partsInDownload,
  now = () => new Date(),
  schedule = waitThenRun,
  tickEveryMs = TICK_EVERY_MS,
  board = createFilingBoard(),
  missingEveryMs = MISSING_EVERY_MS,
  firstMissingAfterMs = FIRST_MISSING_AFTER_MS,
  feedsEveryMs = FEEDS_EVERY_MS,
  giveUpRules = () => Promise.resolve(GIVE_UP_DEFAULTS),
  musicSources = () => Promise.resolve(MUSIC_SOURCES_DEFAULTS),
  settlesForMs = SETTLES_FOR_MS,
  print = () => undefined,
  handOff = { step: () => Promise.resolve() },
}: CreateRequestWorkerOptions) => {
  let isRunning = false;
  const cancels = new Map<string, () => void>();
  const lanes = createTurns();
  const holds = createTurns();
  const targets = createTurns();
  const changes = new Map<string, number>();

  const told = <Result>(running: Promise<Result>): Promise<Result> => {
    void running.catch((error: Error) => {
      print(`Moving requests along failed: ${error.message}`);
    });

    return running;
  };

  const inLane = <Result>(lane: "filing" | "searching", work: () => Promise<Result>) =>
    told(lanes(lane, work));

  const waiting = new Map<string, number>();

  const searchesUnderWay = new Set<string>();
  const stopping = new Set<string>();

  const holding = <Result>(requestId: string, work: () => Promise<Result>) => {
    waiting.set(requestId, (waiting.get(requestId) ?? 0) + 1);

    return told(
      holds(requestId, async () => {
        try {
          return await work();
        } finally {
          changes.set(requestId, (changes.get(requestId) ?? 0) + 1);
        }
      }),
    ).finally(() => {
      const left = (waiting.get(requestId) ?? 1) - 1;

      if (left === 0) {
        waiting.delete(requestId);
      } else {
        waiting.set(requestId, left);
      }
    });
  };

  const at = () => now().toISOString();

  const today = () => at().slice(0, 10);

  /**
   * Writes what a request's indexers are doing onto it, or that they are done, without a failure to
   * write ever reaching the search.
   *
   * @param requestId - The request.
   * @param searching - How its search is going, or `null` once it is over.
   */
  const showSearching = (requestId: string, searching: RequestSearching | null): Promise<void> =>
    requests.update(requestId, { searching }).then(
      () => undefined,
      () => undefined,
    );

  const update = (item: RequestItemRecord, changes: Partial<Omit<RequestItemRecord, "id">>) =>
    items.update(item.id, {
      ...("problem" in changes && !("problemCode" in changes) ? { problemCode: null } : {}),
      ...changes,
      updatedAt: at(),
    });

  const note = async (
    request: MediaRequestRecord,
    message: Message,
    problemCode: ProblemCode | null = null,
  ) => {
    await log.add(request.id, message, problemCode);
    print(`${request.title}: ${message.message}`);
  };

  const isMovedAlong = (request: MediaRequestRecord) =>
    request.approval === "approved" && request.handOff === null;

  const isSearchedByItself = (request: MediaRequestRecord) =>
    isMovedAlong(request) && !request.isPickedByHand;

  const approved = async (): Promise<Found[]> => {
    const [kept, waiting] = await Promise.all([requests.list(), items.list()]);

    return kept.filter(isMovedAlong).map((request) => ({
      request,
      items: waiting.filter((item) => item.requestId === request.id),
    }));
  };

  const searchedByItself = async (): Promise<Found[]> =>
    (await approved()).filter((found) => isSearchedByItself(found.request));

  const profileFor = async (request: MediaRequestRecord): Promise<QualityProfile> =>
    isBookRequest(request.kind)
      ? BOOK_PROFILE
      : (chooseProfile(request, await profiles.list()) ??
        DEFAULT_PROFILES[isMusicRequest(request.kind) ? "music" : "video"]);

  const priorities = async () =>
    new Map((await indexers.list()).map((indexer) => [indexer.id, indexer.priority]));

  const blockedFor = async (requestId: string) =>
    (await blocked.list()).filter(
      (block) => block.requestId === requestId && !blockHasLapsed(block, now()),
    );

  const block = async (
    requestId: string,
    title: string | null,
    indexerId: string | null,
    reason: Message,
    infoHash: string | null = null,
  ) => {
    if (title !== null) {
      await blocked.insert({
        id: randomUUID(),
        requestId,
        title,
        infoHash,
        indexerId,
        reason,
        at: at(),
      });
    }
  };

  const downloadingForOthers = async (
    requestId: string,
  ): Promise<{ title: string; infoHash: string | null }[]> => {
    const own = new Set(
      (await items.list()).flatMap((item) =>
        item.requestId === requestId && item.downloadId !== null ? [item.downloadId] : [],
      ),
    );

    return (await downloads.list())
      .filter(
        (download) =>
          !own.has(download.id) && download.state !== "done" && download.state !== "failed",
      )
      .map((download) => ({ title: download.title, infoHash: hashOfDownload(download) }));
  };

  const protocolsTaken = async (): Promise<Set<ReleaseProtocol>> =>
    new Set(
      (await clients.records())
        .filter((client) => client.isEnabled)
        .flatMap((client) => {
          const protocol = protocolOfClient(client);

          return protocol === null ? [] : [protocol];
        }),
    );

  const isStillWanted = async (id: string): Promise<boolean> => {
    const request = await requests.find(id);

    return request !== null && request.approval !== "refused";
  };

  const isUpgradable = (
    profile: QualityProfile,
    item: RequestItemRecord,
    request: Pick<MediaRequestRecord, "anime" | "animeAudio">,
  ): boolean =>
    !item.isPickedByHand &&
    (item.state === "available" || item.state === "filed") &&
    item.filedTitle !== null &&
    (wantsUpgrade(profile, item.filedTitle) ||
      isIncompleteAlbum(item) ||
      ((request.anime ?? null) !== null &&
        awaitsADub(request.animeAudio ?? profile.animeAudio, item.filedTitle)));

  const send = async (
    request: MediaRequestRecord,
    release: Release,
    holding: readonly RequestItemRecord[],
    score: number,
    isPickedByHand = false,
  ): Promise<{ refused: Message; isTheRelease: boolean; isPassing: boolean } | null> => {
    const url = release.magnetUrl ?? release.downloadUrl;

    if (url === null) {
      return {
        refused: toMessage("requests.mediaRequests.requestWorker.theReleaseHasNoLinkTo"),
        isTheRelease: true,
        isPassing: false,
      };
    }

    if (!(await isStillWanted(request.id))) {
      return null;
    }

    for (const item of holding) {
      await update(item, { state: "chosen", problem: null });
    }

    const sent = await queue.send({
      indexerId: release.indexerId,
      url,
      title: release.title,
      protocol: release.protocol,
      libraryKind: libraryKindOf(request.kind),
      sizeBytes: release.sizeBytes,
      indexerName: release.indexerName,
      minimumSeedSeconds: release.minimumSeedSeconds,
      minimumRatio: release.minimumRatio,
    });

    if ("refused" in sent) {
      for (const item of holding) {
        await update(item, {
          state: item.state === "chosen" ? "wanted" : item.state,
          problem: sent.refused,
          problemCode: sent.problemCode,
          lastSearchedAt: at(),
        });
      }

      const isPassing =
        sent.isTheRelease && sent.refused.code !== null && PASSING_PROBLEMS.has(sent.refused.code);

      if (isPassing) {
        await block(request.id, release.title, release.indexerId, sent.refused);
      }

      return { refused: sent.refused, isTheRelease: sent.isTheRelease, isPassing };
    }

    if (!(await isStillWanted(request.id))) {
      await queue.remove(sent.id, true).catch(() => false);

      return null;
    }

    await downloads.update(sent.id, { requestId: request.id, isUnneeded: false, updatedAt: at() });
    print(`${request.title}: sent ${release.title} to ${sent.clientName}.`);

    for (const item of holding) {
      await update(item, {
        state: "downloading",
        problem: null,
        releaseTitle: release.title,
        indexerId: release.indexerId,
        downloadId: sent.id,
        score,
        attempts: 0,
        isPickedByHand,
        lastSearchedAt: at(),
      });
    }

    await events.add({
      kind: "chosen",
      title: request.title,
      requestId: request.id,
      requestedById: request.requestedById,
      releaseTitle: release.title,
    });
    return null;
  };

  const versionProfileOf = async (
    request: MediaRequestRecord,
    versionProfileId: string | null | undefined,
  ): Promise<QualityProfile> =>
    versionProfileId === null || versionProfileId === undefined
      ? profileFor(request)
      : ((await profiles.list()).find((profile) => profile.id === versionProfileId) ??
        profileFor(request));

  const keepQuestions = async (
    request: MediaRequestRecord,
    releases: readonly Release[],
    unsettled: JudgedForRequest["unsettled"],
  ) => {
    const asked = releases.reduce(
      (kept, release) => {
        const reading = unsettled.get(release.id);

        return reading === undefined
          ? kept
          : askWhichEpisode(
              kept,
              release,
              reading,
              parseReleaseName(release.title).group,
              randomUUID(),
              at(),
            );
      },
      (await requests.find(request.id))?.animeQuestions ?? [],
    );

    await requests.update(request.id, { animeQuestions: asked, updatedAt: at() });
    await note(
      request,
      toMessage("requests.mediaRequests.requestWorker.heldUntilSomebodySaysWhich", {
        count: releases.length,
      }),
    );
  };

  const fetchFrom = async (
    found: Found,
    releases: readonly Release[],
    isFetching: (item: RequestItemRecord) => boolean,
    fewestHeld = 0,
  ): Promise<{ isSent: boolean; said: Message }> => {
    const versions = [...new Set(found.items.map((item) => item.versionProfileId ?? null))].filter(
      (version) =>
        found.items.some((item) => (item.versionProfileId ?? null) === version && isFetching(item)),
    );

    if (versions.length <= 1) {
      return fetchVersion(found, releases, isFetching, versions[0] ?? null, fewestHeld);
    }

    const [first, ...rest] = versions;
    const firstOutcome = await fetchVersion(found, releases, isFetching, first ?? null);
    const others = [];

    for (const version of rest) {
      others.push(await fetchVersion(found, releases, isFetching, version));
    }

    return {
      isSent: firstOutcome.isSent || others.some((outcome) => outcome.isSent),
      said: toReasonsMessage([firstOutcome.said, ...others.map((outcome) => outcome.said)]),
    };
  };

  const fetchVersion = async (
    { request, items: every }: Found,
    releases: readonly Release[],
    isFetching: (item: RequestItemRecord) => boolean,
    version: string | null,
    fewestHeld = 0,
  ): Promise<{ isSent: boolean; said: Message }> => {
    const all = every.filter((item) => (item.versionProfileId ?? null) === version);
    const judged = judgeForRequest({
      request,
      items: all,
      releases,
      profile: await versionProfileOf(request, version),
      blocked: await blockedFor(request.id),
      priorities: await priorities(),
      isFetching,
      takes: await protocolsTaken(),
      downloading: await downloadingForOthers(request.id),
    });
    const pickedId =
      fewestHeld === 0
        ? judged.pickedId
        : (judged.releases.find(
            (release) =>
              (judged.holding.get(release.id)?.length ?? 0) >= fewestHeld &&
              judged.judgements.find((judgement) => judgement.releaseId === release.id)
                ?.isRejected === false,
          )?.id ?? null);
    const picked = judged.releases.find((release) => release.id === pickedId);
    const holding = picked === undefined ? undefined : judged.holding.get(picked.id);
    const score = judged.judgements.find((judgement) => judgement.releaseId === pickedId);
    const forIt = judged.releases.length;

    if (picked === undefined || holding === undefined || score === undefined) {
      const asking = judged.releases.filter(
        (release) =>
          judged.unsettled.has(release.id) &&
          judged.judgements.find((judgement) => judgement.releaseId === release.id)?.rejections
            .length === 1,
      );

      if (asking.length > 0) {
        await keepQuestions(request, asking, judged.unsettled);
      }

      const best = judged.releases[0];
      const [firstWhy, ...restWhy] = judged.judgements[0]?.rejections ?? [];

      return {
        isSent: false,
        said:
          best === undefined || firstWhy === undefined
            ? toMessage("requests.mediaRequests.noneFoundForIt", { count: releases.length })
            : toMessage("requests.mediaRequests.requestWorker.forItOfThemForItAnd", {
                forIt,
                title: best.title,
                why: toReasonsMessage([firstWhy, ...restWhy]),
              }),
      };
    }

    const fallbacks = judged.releases.filter(
      (release) =>
        release.id !== picked.id &&
        (judged.holding.get(release.id)?.length ?? 0) >= Math.max(fewestHeld, 1) &&
        judged.judgements.find((judgement) => judgement.releaseId === release.id)?.isRejected ===
          false,
    );
    const first = await send(request, picked, holding, score.score);
    let sentTitle = first === null ? picked.title : null;

    if (first?.isTheRelease === true) {
      const failedIndexers = new Set(first.isPassing ? [] : [picked.indexerId]);
      let awayTries = first.isPassing ? 1 : 0;

      for (const release of fallbacks) {
        const holdingIt = judged.holding.get(release.id);
        const scored = judged.judgements.find((judgement) => judgement.releaseId === release.id);

        if (
          holdingIt === undefined ||
          scored === undefined ||
          failedIndexers.has(release.indexerId)
        ) {
          continue;
        }

        if (awayTries >= MOST_AWAY_TRIES) {
          break;
        }

        const problem = await send(request, release, holdingIt, scored.score);

        if (problem === null) {
          sentTitle = release.title;
          break;
        }

        if (!problem.isTheRelease) {
          break;
        }

        if (problem.isPassing) {
          awayTries += 1;
        } else {
          failedIndexers.add(release.indexerId);
        }
      }
    }

    return first === null || sentTitle !== null
      ? {
          isSent: true,
          said: toMessage("requests.mediaRequests.requestWorker.choseTitleTheBestOfForIt", {
            title: sentTitle ?? picked.title,
            forIt,
          }),
        }
      : {
          isSent: false,
          said: toMessage("requests.mediaRequests.choseButCouldNotSend", {
            title: picked.title,
            problem: first.refused,
          }),
        };
  };

  const describeSearch = (search: ReleaseSearch): Message => {
    if (search.track !== undefined) {
      return toMessage("requests.mediaRequests.searchWhat.song", { song: search.track });
    }

    if (search.album !== undefined) {
      return toMessage("requests.mediaRequests.searchWhat.album", { album: search.album });
    }

    return search.season === undefined
      ? toMessage("requests.mediaRequests.searchWhat.it")
      : search.episode === undefined
        ? toMessage("requests.mediaRequests.searchWhat.season", { season: search.season })
        : toMessage("common.searchWhatEpisode", {
            season: search.season.toString().padStart(2, "0"),
            episode: search.episode.toString().padStart(2, "0"),
          });
  };

  /**
   * Searches the indexers for what a request is to fetch, holding the request only while what they
   * found is judged and sent, so nothing else done to it waits on the indexers.
   *
   * @param listed - The request, as it was listed.
   * @param since - How many times each request had been changed when it was listed.
   * @param choose - What to fetch of the request, as it is once it is held.
   * @returns Whether it was searched for.
   */
  const searchFor = async (
    listed: Found,
    since: ReadonlyMap<string, number>,
    choose: (found: Found) => Promise<RequestItemRecord[]>,
  ): Promise<boolean> => {
    const begun = await holding(listed.request.id, async () => {
      const held = await asNow(listed, since);
      const fetching = held === null || !isSearchedByItself(held.request) ? [] : await choose(held);

      if (held === null || fetching.length === 0) {
        return null;
      }

      for (const item of fetching.filter((one) => one.state === "wanted")) {
        await update(item, { state: "searching", problem: null, problemCode: null });
      }

      return { found: held, fetching };
    });

    if (begun === null) {
      return false;
    }

    const { found, fetching } = begun;
    const id = found.request.id;

    stopping.delete(id);
    searchesUnderWay.add(id);
    const begunAs = new Map(
      fetching.map((item) => [item.id, item.state === "wanted" ? "searching" : item.state]),
    );
    const pending = new Set(fetching.map((item) => item.id));
    const isPending = (item: RequestItemRecord) =>
      pending.has(item.id) && begunAs.get(item.id) === item.state;
    const queries = [
      ...new Set([
        searchTitleOf(found.request),
        ...found.request.aliases.slice(0, MOST_ALIASES_SEARCHED).map(queryTitleOf),
      ]),
    ];
    const plans = planSearches(
      found.request,
      found.items,
      fetching,
      today(),
      isMusicRequest(found.request.kind) ? await musicSources() : undefined,
    );
    const among = indexersFor(found.request, await indexers.list());
    let isGone = false;

    const run = async (
      search: ReleaseSearch,
      itemIds: readonly string[],
      asking: readonly string[] = queries,
      fewestHeld = 0,
    ) => {
      for (const query of asking) {
        if (isGone || stopping.has(id)) {
          return true;
        }

        const startedAt = at();
        let outcome: ReleaseSearchOutcome;

        try {
          outcome = await indexers.search({ ...search, query }, null, {
            among,
            onProgress: (asking) => showSearching(id, { startedAt, indexers: asking }),
          });
        } finally {
          await showSearching(id, null);
        }

        if (stopping.has(id)) {
          return true;
        }

        const isSent = await holding(id, async () => {
          const current = await find(id);

          if (current === null) {
            isGone = true;

            return true;
          }

          const fetched = await fetchFrom(
            current,
            outcome.releases,
            (item) => itemIds.includes(item.id) && isPending(item),
            fewestHeld,
          );
          const what = describeSearch(search);
          const searched =
            outcome.indexers.length === 0
              ? toMessage("requests.mediaRequests.noIndexerOn")
              : toMessage("requests.mediaRequests.foundByIndexers", {
                  found: outcome.releases.length,
                  fetched: fetched.said,
                  count: outcome.indexers.length,
                });

          await note(
            current.request,
            query === search.query || query === queries[0]
              ? toMessage("requests.mediaRequests.searched", { what, outcome: searched })
              : toMessage("requests.mediaRequests.searchedAs", { what, query, outcome: searched }),
          );

          for (const report of outcome.indexers) {
            if (report.problem !== null) {
              await note(
                current.request,
                toMessage("requests.mediaRequests.indexerCouldNotAnswer", {
                  indexer: report.indexerName,
                  problem: report.problem,
                }),
                report.problemCode,
              );
            }
          }

          return fetched.isSent;
        });

        if (isSent) {
          for (const item of await items.list()) {
            if (itemIds.includes(item.id) && !isPending(item)) {
              pending.delete(item.id);
            }
          }

          return !itemIds.some((itemId) => pending.has(itemId));
        }
      }

      return false;
    };

    const runPlan = async (plan: PlannedSearch): Promise<boolean> =>
      run(
        plan.search,
        plan.itemIds,
        plan.queries ?? (isMusicRequest(found.request.kind) ? [plan.search.query ?? ""] : queries),
        plan.fallback === undefined ? 0 : Math.ceil(plan.itemIds.length * BATCH_SHARE),
      );

    const series = seriesOfBook(found.request);

    for (const plan of plans) {
      const isFetched = await runPlan(plan);

      if (!isFetched && series !== null) {
        await run(plan.search, plan.itemIds, [queryTitleOf(series)]);
      }

      if (!isFetched && plan.fallback !== undefined) {
        for (const next of plan.fallback) {
          if (next.itemIds.some((itemId) => pending.has(itemId))) {
            await runPlan(next);
          }
        }
      } else if (
        !isFetched &&
        plan.search.season !== undefined &&
        plan.search.episode === undefined &&
        found.request.kind === "series"
      ) {
        for (const item of fetching.filter((one) => plan.itemIds.includes(one.id))) {
          if (pending.has(item.id) && item.episode !== null) {
            await run({ ...plan.search, episode: item.episode }, [item.id], queries.slice(0, 1));
          }
        }
      }
    }

    const wasStopped = stopping.has(id);

    await holding(id, async () => {
      for (const item of (await items.list()).filter(isPending)) {
        await update(item, {
          state: item.state === "searching" ? "wanted" : item.state,
          problem:
            item.state === "searching"
              ? wasStopped
                ? SEARCH_STOPPED
                : (item.problem ?? NOTHING_FOUND)
              : item.problem,
          problemCode:
            item.state === "searching" && (wasStopped || item.problem === null)
              ? null
              : item.problemCode,
          lastSearchedAt: at(),
        });
      }

      if (wasStopped) {
        await note(
          found.request,
          toMessage("requests.mediaRequests.requestWorker.stoppedSearchingAsAsked"),
        );
      }
    });

    stopping.delete(id);
    searchesUnderWay.delete(id);

    return true;
  };
  const release = async ({ request, items: all }: Found) => {
    const isChoosing = isAskingNarration(request);
    const out = all.filter(
      (item) =>
        item.state === "waiting" &&
        (item.airDate === null ? item.season === null : item.airDate <= today()) &&
        !(isChoosing && item.format === "audiobook"),
    );

    for (const item of out) {
      await update(item, { state: "wanted", problem: null, lastSearchedAt: null });
    }

    if (out.length > 0) {
      await note(
        request,
        request.kind === "film" ||
          request.kind === "album" ||
          request.kind === "song" ||
          request.kind === "book"
          ? toMessage("requests.mediaRequests.requestWorker.itIsOutAndWanted")
          : toMessage(
              request.kind === "artist"
                ? "requests.mediaRequests.albumsOut"
                : "requests.mediaRequests.episodesOut",
              { count: out.length },
            ),
      );
    }
  };

  const giveUp = async (
    request: MediaRequestRecord,
    item: RequestItemRecord,
    problem: Message,
    problemCode: ProblemCode | null = null,
  ) => {
    await update(item, { state: "failed", problem, problemCode });
    await events.add({
      kind: "stuck",
      title: request.title,
      requestId: request.id,
      requestedById: request.requestedById,
      problem,
    });
  };

  const letGo = (
    item: RequestItemRecord,
    problem: Message,
  ): Partial<Omit<RequestItemRecord, "id">> =>
    item.filePath === null
      ? {
          state: item.airDate !== null && item.airDate > today() ? "waiting" : "wanted",
          problem,
          downloadId: null,
          releaseTitle: null,
          score: null,
          isPickedByHand: false,
          lastSearchedAt: null,
        }
      : {
          state: "available",
          problem,
          downloadId: null,
          releaseTitle: item.filedTitle,
          score: item.filedScore,
          isPickedByHand: false,
        };

  const follow = async ({ request, items: all }: Found) => {
    const defaults = await giveUpRules();
    const ownRules = new Map(
      (await clients.records()).map((client) => [client.id, client.giveUpRules]),
    );
    const within = (count: number | null, unitMs: number) =>
      count === null ? null : count * unitMs;

    for (const [downloadId, fetching] of groupedByDownload(all, "downloading")) {
      const download = downloadId === null ? null : await downloads.find(downloadId);

      if (download === null) {
        for (const item of fetching) {
          await update(
            item,
            letGo(
              item,
              toMessage("requests.mediaRequests.requestWorker.theDownloadWasTakenOutBefore2"),
            ),
          );
        }

        await note(
          request,
          toMessage("requests.mediaRequests.requestWorker.itsDownloadWasTakenOutBefore"),
        );
        continue;
      }

      if (download.state === "done") {
        for (const item of fetching) {
          await update(item, { state: "filing", attempts: 0 });
        }

        continue;
      }

      const rules = rulesOfClient(defaults, ownRules.get(download.clientId));
      const judged = judgeDownload(download, now(), {
        metadataForMs: within(rules.metadataMinutes, MINUTE_MS),
        stalledForMs: within(rules.stalledMinutes, MINUTE_MS),
        settlesForMs,
        wouldTakeLongerThanMs: within(rules.slowMinutes, MINUTE_MS),
      });

      if (!judged.isDoomed) {
        continue;
      }

      const reason = judged.reason ?? toMessage("common.theDownloadFailed");

      await block(
        request.id,
        download.title,
        fetching[0]?.indexerId ?? null,
        reason,
        hashOfDownload(download),
      );
      await queue.remove(download.id, true);

      for (const item of fetching) {
        await update(
          item,
          letGo(
            item,
            toMessage("requests.mediaRequests.requestWorker.reasonTryingTheNextBestRelease", {
              reason,
            }),
          ),
        );
      }

      await note(
        request,
        toMessage("requests.mediaRequests.requestWorker.titleFailedReasonItIsBlocklisted", {
          title: download.title,
          reason,
        }),
      );
    }
  };

  /**
   * Marks the other books of a series that a pack filed for one of them held as here, each in the
   * folder it was filed in, with its parts, and in the formats the pack was fetched for and held it
   * in, so none of them is fetched again; never an audiobook missing parts, which is still wanted.
   *
   * @param request - The book the pack was fetched for.
   * @param books - Every book the pack held, and where it was filed.
   * @param formats - The formats it was fetched for.
   * @param title - The pack's name.
   */
  const fileTheSeriesOthers = async (
    request: MediaRequestRecord,
    books: readonly ShelvedBook[],
    formats: readonly BookFormat[],
    title: string,
  ): Promise<void> => {
    const series = request.seriesRequestId ?? null;

    if (series === null || books.length < 2) {
      return;
    }

    for (const other of (await requests.list()).filter(
      (one) => one.seriesRequestId === series && one.id !== request.id,
    )) {
      const shelf = books.find((book) => isSameBook(book.title, other.title));

      if (shelf === undefined) {
        continue;
      }

      const waiting = (await items.list()).filter(
        (item) =>
          item.requestId === other.id &&
          formats.includes(item.format ?? "ebook") &&
          shelf.formats.includes(item.format ?? "ebook") &&
          (item.format !== "audiobook" || shelf.parts.missing.length === 0) &&
          (item.state === "waiting" ||
            item.state === "wanted" ||
            item.state === "searching" ||
            item.state === "failed"),
      );

      for (const item of waiting) {
        await update(item, {
          state: "filed",
          filePath: shelf.folder,
          filedTitle: title,
          problem: null,
          problemCode: null,
          ...(item.format === "audiobook" && shelf.parts.count > 1
            ? { trackCount: shelf.parts.count, filedTrackCount: shelf.parts.count }
            : {}),
        });
      }

      if (waiting.length > 0) {
        await note(
          other,
          toMessage("requests.mediaRequests.requestWorker.filedFromThePack", { title }),
        );
      }
    }
  };

  const fileFinished = async (
    { request, items: all }: Found,
    isPicked: (downloadId: string | null) => boolean = () => true,
  ) => {
    for (const [downloadId, filing] of [...groupedByDownload(all, "filing")].filter(
      ([downloadId]) => isPicked(downloadId),
    )) {
      board.idle();

      const download = downloadId === null ? null : await downloads.find(downloadId);
      const client =
        download === null
          ? undefined
          : (await clients.records()).find((one) => one.id === download.clientId);

      if (download === null || client === undefined) {
        for (const item of filing) {
          await update(
            item,
            letGo(
              item,
              toMessage("requests.mediaRequests.requestWorker.theDownloadWasTakenOutBefore"),
            ),
          );
        }

        continue;
      }

      if (STILL_FETCHING.includes(download.state)) {
        for (const item of filing) {
          await update(item, { state: "downloading" });
        }

        continue;
      }

      board.begin(download.id);

      const attempts = (filing[0]?.attempts ?? 0) + 1;

      const retryOrFail = async (
        problem: Message,
        isATry = true,
        problemCode: ProblemCode | null = null,
      ) => {
        if (filing[0]?.problem?.message !== problem.message) {
          await note(
            request,
            toMessage("requests.mediaRequests.notFiled", { title: download.title, problem }),
            problemCode,
          );
        }

        for (const item of filing) {
          await (!isATry
            ? update(item, { problem, problemCode })
            : attempts >= MOST_FILING_ATTEMPTS
              ? giveUp(request, item, problem, problemCode)
              : update(item, { problem, problemCode, attempts }));
        }

        if (
          download.filingProblem?.message !== problem.message ||
          download.filingProblemCode !== problemCode
        ) {
          await downloads.update(download.id, {
            filingProblem: problem,
            filingProblemCode: problemCode,
            updatedAt: at(),
          });
        }
      };

      if (download.contentPath === null) {
        await retryOrFail(
          toMessage("requests.mediaRequests.requestWorker.nameHasNotSaidWhereIt", {
            name: client.name,
          }),
        );
        continue;
      }

      const path = mapClientPath(download.contentPath, client);
      const hasBeenRechecked = filing.some((item) => item.problemCode === "DownloadNeverWritten");
      const stretch =
        download.protocol === "torrent" && !hasBeenRechecked
          ? await Promise.all([findDownloadedFiles(path), queue.layoutOf(download.id)])
              .then(([files, layout]) => findUnwrittenStretch(files, layout))
              .catch(() => null)
          : null;

      if (stretch !== null) {
        const problem = toMessage(
          "requests.mediaRequests.requestWorker.partOfNameWasNeverWritten",
          {
            name: basename(stretch.path),
            clientName: client.name,
          },
        );
        if (await queue.recheck(download.id)) {
          await note(
            request,
            toMessage("requests.mediaRequests.requestWorker.titleIsCheckedAgainBeforeFiling", {
              title: download.title,
              clientName: client.name,
            }),
            "DownloadNeverWritten",
          );

          for (const item of filing) {
            await update(item, {
              state: "downloading",
              problem,
              problemCode: "DownloadNeverWritten",
            });
          }

          continue;
        }

        await retryOrFail(problem, true, "DownloadNeverWritten");
        continue;
      }

      const [only] = filing;
      const want = only === undefined || filing.length > 1 ? null : fullListeningOf(request, only);
      const have = want === null ? null : await measure(path);

      if (only !== undefined && want !== null && have !== null && have < want * UNABRIDGED_SHARE) {
        const why = toMessage("requests.mediaRequests.requestWorker.itIsAbridgedHaveAgainstWant", {
          have: listeningTime(have),
          want: listeningTime(want),
        });

        await block(request.id, download.title, only.indexerId, why, hashOfDownload(download));
        await update(only, letGo(only, why));
        await note(
          request,
          toMessage("requests.mediaRequests.requestWorker.titleWasNotFiledFirstRefusalIt", {
            title: download.title,
            firstRefusal: why,
          }),
        );
        continue;
      }

      const parts =
        only?.format === "audiobook" && filing.length === 1
          ? await readParts(path, request.title)
          : null;

      if (only !== undefined && parts !== null && parts.missing.length > 0) {
        const why = toMessage("requests.mediaRequests.requestWorker.itIsMissingParts", {
          parts: parts.missing.join(", "),
          count: parts.missing.length,
        });

        await block(request.id, download.title, only.indexerId, why, hashOfDownload(download));
        await update(only, letGo(only, why));
        await note(
          request,
          toMessage("requests.mediaRequests.requestWorker.titleWasNotFiledFirstRefusalIt", {
            title: download.title,
            firstRefusal: why,
          }),
        );
        continue;
      }

      try {
        const { filed, named, missing, refused, trackCounts, books } = await placing.run(
          (progress) => {
            board.report(download.id, progress);
          },
          async () =>
            isMusicRequest(request.kind)
              ? {
                  ...(await fileMusic(
                    request,
                    filing,
                    path,
                    keepsItsFiles(download.protocol, client),
                  )),
                  refused: NOTHING_REFUSED,
                  books: undefined,
                  named: undefined,
                }
              : isBookRequest(request.kind)
                ? {
                    ...(await fileBooks(
                      request,
                      filing,
                      path,
                      keepsItsFiles(download.protocol, client),
                    )),
                    refused: NOTHING_REFUSED,
                    trackCounts: NO_TRACKS,
                    named: undefined,
                  }
                : {
                    ...(await file(
                      request,
                      keepingSharedFiles(filing, all),
                      path,
                      keepsItsFiles(download.protocol, client),
                      probe,
                      await refusalsFor(request, filing),
                    )),
                    trackCounts: NO_TRACKS,
                    books: undefined,
                  },
        );
        const short: RequestItemRecord[] = [];

        for (const item of filing) {
          const path = filed.get(item.id);
          const why = refused.get(item.id);

          if (why !== undefined || path === undefined) {
            await update(item, {
              ...letGo(
                item,
                why ?? toMessage("requests.mediaRequests.requestWorker.itWasNotInWhatWas"),
              ),
              ...(why === undefined
                ? {
                    missingFrom: missingFromToo(item, {
                      title: download.title,
                      infoHash: hashOfDownload(download),
                    }),
                  }
                : {}),
            });
            continue;
          }

          const filedTitle = filedAs(path, item.releaseTitle);
          const score =
            filedTitle === null || filedTitle === item.releaseTitle
              ? item.score
              : await scoreOfFiled(filedTitle, download, request, filing.length);

          const filedTrackCount = trackCounts.get(item.id) ?? null;
          const isShort = isIncompleteAlbum({ trackCount: item.trackCount, filedTrackCount });

          if (isShort) {
            short.push(item);
          }

          await update(item, {
            state: "filed",
            problem: isShort
              ? toMessage("requests.mediaRequests.requestWorker.filedOfTotalTracks", {
                  filed: (filedTrackCount ?? 0).toString(),
                  total: (item.trackCount ?? 0).toString(),
                })
              : null,
            filePath: path,
            filedTitle,
            releaseName: releaseNameOf(named?.get(item.id) ?? null, item.releaseTitle),
            score,
            filedScore: score,
            attempts: 0,
            ...(filedTrackCount === null ? {} : { filedTrackCount }),
            ...(parts === null || parts.count < 2
              ? {}
              : { trackCount: parts.count, filedTrackCount: parts.count }),
            ...(have === null ? {} : { filedMinutes: Math.round(have) }),
            heldQuality: null,
            ...downloadFacts(download),
          });
        }

        if (short.length > 0) {
          await block(
            request.id,
            download.title,
            filing[0]?.indexerId ?? null,
            toMessage("requests.mediaRequests.requestWorker.itWasMissingTracks"),
            hashOfDownload(download),
          );
        }

        await fileTheSeriesOthers(
          request,
          books ?? [],
          filing.flatMap((item) =>
            item.format === null || item.format === undefined ? [] : [item.format],
          ),
          download.title,
        );

        const firstRefusal = [...refused.values()][0];

        if (firstRefusal !== undefined) {
          await block(
            request.id,
            download.title,
            filing[0]?.indexerId ?? null,
            firstRefusal,
            hashOfDownload(download),
          );
          await note(
            request,
            toMessage("requests.mediaRequests.requestWorker.titleWasNotFiledFirstRefusalIt", {
              title: download.title,
              firstRefusal,
            }),
          );
        }

        if (missing.length === filing.length) {
          await block(
            request.id,
            download.title,
            filing[0]?.indexerId ?? null,
            toMessage("requests.mediaRequests.requestWorker.itHeldNothingAskedFor"),
            hashOfDownload(download),
          );
        }

        const album = filing.find((item) => filed.has(item.id) && item.musicBrainzId !== null);
        const book = isBookRequest(request.kind)
          ? filing.find((item) => filed.has(item.id))
          : undefined;
        const folder =
          book !== undefined
            ? (filed.get(book.id) ?? "")
            : album === undefined
              ? libraryFolderOf(request)
              : request.kind === "song"
                ? dirname(filed.get(album.id) ?? "")
                : (filed.get(album.id) ?? "");

        if (filed.size > 0) {
          await downloads.update(download.id, {
            filedInto: folder,
            filingProblem: null,
            filingProblemCode: null,
            updatedAt: at(),
          });
          await events.add({
            kind: "filed",
            title: request.title,
            requestId: request.id,
            requestedById: request.requestedById,
            requestKind: request.kind,
            tmdbId: request.tmdbId,
            musicBrainzId:
              request.kind === "song"
                ? (request.song?.albumMusicBrainzId ?? null)
                : (album?.musicBrainzId ?? null),
            libraryId: request.libraryId,
            folder,
          });
          await note(
            request,
            toMessage("requests.mediaRequests.requestWorker.filedSizeFromTitleIntoFolder", {
              size: filed.size.toString(),
              title: download.title,
              folder,
            }),
          );
        }
      } catch (error) {
        const why = whyNotFiled(error instanceof Error ? error : null, path, client.name);

        await retryOrFail(why.problem, why.isATry, why.problemCode);
      }
    }
  };

  const fileSentVideo = async (
    into: { libraryPath: string; title: string; year: number | null },
    libraryKind: LibraryKind,
    parsed: ReturnType<typeof parseReleaseName>,
    path: string,
    isKeepingSource: boolean,
    releaseTitle: string,
  ): Promise<string | null> => {
    const wanted =
      libraryKind === "movies"
        ? [{ id: "film", season: null, episode: null }]
        : await episodesInDownload(path, parsed);
    const { filed } = await file(
      { ...into, libraryFolder: null, seasonFolders: [] },
      wanted.map((one) => ({ ...one, title: "", airDate: null, filePath: null, releaseTitle })),
      path,
      isKeepingSource,
      probe,
    );

    return filed.size === 0 ? null : libraryFolderOf({ ...into, libraryFolder: null });
  };

  const fileSentAlbum = async (
    title: string,
    libraryPath: string,
    path: string,
    isKeepingSource: boolean,
  ): Promise<string | null> => {
    const [artist = title, album = title] = title.split(/\s+-\s+/);
    const { filed } = await fileMusic(
      { kind: "album", libraryPath, title: artist, artistName: artist },
      [{ id: "album", title: album, airDate: null, filePath: null, heldQuality: null }],
      path,
      isKeepingSource,
    );

    return filed.get("album") ?? null;
  };

  const fileSentBook = async (
    title: string,
    libraryPath: string,
    path: string,
    isKeepingSource: boolean,
  ): Promise<string | null> => {
    const split = title.indexOf(" - ");
    const author = split === -1 ? null : title.slice(0, split).trim();
    const book = split === -1 ? title : title.slice(split + 3).trim();
    const { filed } = await fileBooks(
      { libraryPath, title: book, artistName: author },
      [{ id: "book", title: book }],
      path,
      isKeepingSource,
      { isNamedByItsFiles: true },
    );

    return filed.get("book") ?? null;
  };

  /**
   * Says on each finished download a request sent and no longer waits for — one its films or
   * episodes came from elsewhere while it downloaded, one it was refused for, saying why, or one
   * whose request was taken away — that nothing will file it, so it is not left looking done with nothing said, and marks it as needed by
   * nothing, so it is cleared away once it has seeded as its indexer asks, unless somebody files it
   * into a library or takes it out first. Nothing is said while any release is still being sent, as
   * which request it is for is not yet known.
   */
  const sayWhatNobodyWaitsFor = async () => {
    const all = await items.list();

    if (all.some((item) => item.state === "chosen")) {
      return;
    }

    const claimed = new Set(
      all.flatMap((item) => (item.downloadId === null ? [] : [item.downloadId])),
    );
    const unneeded = (await downloads.list()).filter(
      (download) =>
        download.state === "done" &&
        (download.requestId ?? null) !== null &&
        download.libraryId === null &&
        download.filedInto === null &&
        download.isUnneeded !== true &&
        !claimed.has(download.id),
    );
    const blocks = unneeded.length === 0 ? [] : await blocked.list();

    for (const download of unneeded) {
      const hash = hashOfDownload(download);
      const block = blocks.find(
        (one) =>
          one.requestId === download.requestId &&
          (one.title === download.title || (hash !== null && one.infoHash === hash)),
      );

      await downloads.update(download.id, {
        filingProblem:
          block?.reason ?? toMessage("requests.mediaRequests.requestWorker.noRequestWaitsForIt"),
        filingProblemCode: null,
        isUnneeded: true,
        updatedAt: at(),
      });
    }
  };

  const fileSentByHand = async (isPicked: (downloadId: string) => boolean = () => true) => {
    const claimed = await claimedDownloads();
    const finished = (await downloads.list()).filter(
      (download) => isFileableByHand(download, claimed) && isPicked(download.id),
    );
    for (const download of finished) {
      board.begin(download.id);

      const client = (await clients.records()).find((one) => one.id === download.clientId);
      const parsed = parseReleaseName(download.title);
      const into = {
        libraryPath: download.libraryPath ?? "",
        title: parsed.title,
        year: parsed.year,
      };

      const couldNot = async (
        problem: Message,
        isATry = true,
        problemCode: ProblemCode | null = null,
      ) => {
        await downloads.update(download.id, {
          filingProblem: problem,
          filingProblemCode: problemCode,
          filingAttempts: download.filingAttempts + (isATry ? 1 : 0),
          updatedAt: at(),
        });
      };

      if (client === undefined || download.contentPath === null) {
        await couldNot(
          client === undefined
            ? toMessage("requests.mediaRequests.itsClientHasNotSaidWhere")
            : toMessage("requests.mediaRequests.requestWorker.nameHasNotSaidWhereIt", {
                name: client.name,
              }),
        );
        continue;
      }

      if (parsed.title === "") {
        await couldNot(toMessage("requests.mediaRequests.requestWorker.itsNameDoesNotSayWhat"));
        continue;
      }

      const path = mapClientPath(download.contentPath, client);

      try {
        const folder = await placing.run(
          (progress) => {
            board.report(download.id, progress);
          },
          async () =>
            download.libraryKind === "music"
              ? await fileSentAlbum(
                  parsed.title,
                  into.libraryPath,
                  path,
                  keepsItsFiles(download.protocol, client),
                )
              : isBookKind(download.libraryKind)
                ? await fileSentBook(
                    parsed.title,
                    into.libraryPath,
                    path,
                    keepsItsFiles(download.protocol, client),
                  )
                : await fileSentVideo(
                    into,
                    download.libraryKind,
                    parsed,
                    path,
                    keepsItsFiles(download.protocol, client),
                    download.title,
                  ),
        );

        if (folder === null) {
          await couldNot(
            download.libraryKind === "music"
              ? toMessage("requests.mediaRequests.requestWorker.noTrackInItCouldBe")
              : isBookKind(download.libraryKind)
                ? toMessage("requests.mediaRequests.requestWorker.noBookInItCouldBe")
                : toMessage("requests.mediaRequests.requestWorker.noVideoInItCouldBe"),
          );
          continue;
        }

        const isStillWhereItGoes = await targets(download.id, async () => {
          const current = await downloads.find(download.id);

          if (
            current !== null &&
            (current.libraryId !== download.libraryId ||
              current.libraryPath !== download.libraryPath)
          ) {
            return false;
          }

          await downloads.update(download.id, {
            filedInto: folder,
            filingProblem: null,
            filingProblemCode: null,
            updatedAt: at(),
          });

          return true;
        });

        if (!isStillWhereItGoes) {
          continue;
        }

        await events.add({
          kind: "imported",
          title: download.title,
          libraryId: download.libraryId ?? "",
          folder,
        });
        print(`Filed ${download.title} into ${folder}.`);
      } catch (error) {
        const why = whyNotFiled(error instanceof Error ? error : null, path, client.name);

        await couldNot(why.problem, why.isATry, why.problemCode);
      }
    }
  };

  const claimedDownloads = async (): Promise<Set<string>> =>
    new Set(
      (await items.list()).flatMap((item) => (item.downloadId === null ? [] : [item.downloadId])),
    );

  const dueForFiling = async (): Promise<string[]> => {
    const [held, sent, claimed] = await Promise.all([
      approved(),
      downloads.list(),
      claimedDownloads(),
    ]);
    const finished = new Set(
      sent
        .filter((download) => download.state === "done" && download.filedInto === null)
        .map((download) => download.id),
    );

    return [
      ...held.flatMap((found) =>
        found.items.flatMap((item) =>
          (item.state === "filing" || item.state === "downloading") &&
          item.downloadId !== null &&
          finished.has(item.downloadId)
            ? [item.downloadId]
            : [],
        ),
      ),
      ...sent
        .filter((download) => isFileableByHand(download, claimed))
        .map((download) => download.id),
    ];
  };

  const moveAlong = () =>
    inLane("filing", async () => {
      const asked = new Set(board.asked());
      const askedUpTo = board.mark();
      const isAsked = (downloadId: string | null) => downloadId !== null && asked.has(downloadId);

      board.line(await dueForFiling());

      try {
        if (asked.size > 0) {
          const holdingAsked = async () =>
            (await approved()).filter((found) =>
              found.items.some((item) => isAsked(item.downloadId)),
            );

          await eachHeld(holdingAsked, isMovedAlong, follow);
          await eachHeld(holdingAsked, isMovedAlong, async (found) => {
            await fileFinished(found, isAsked);
            board.idle();
          });
          await fileSentByHand(isAsked);
          board.idle();
        }

        for (const step of [
          release,
          follow,
          async (found: Found) => {
            await fileFinished(found, (downloadId) => !isAsked(downloadId));
            board.idle();
          },
        ]) {
          await eachHeld(approved, isMovedAlong, step);
        }

        await fileSentByHand((downloadId) => !isAsked(downloadId));
        board.idle();
        await sayWhatNobodyWaitsFor();
        await handOff.step();
      } finally {
        board.settle(askedUpTo);
      }
    });

  const unsearchedOf = (found: Found) =>
    Promise.resolve(
      found.items.filter(
        (item) => item.state === "wanted" && item.lastSearchedAt === null && item.isFollowed,
      ),
    );

  let newSearch: Promise<void> | null = null;

  const searchNew = (): Promise<void> => {
    newSearch ??= inLane("searching", async () => {
      newSearch = null;

      const since = new Map(changes);

      for (const listed of await searchedByItself()) {
        if ((await unsearchedOf(listed)).length > 0) {
          await searchFor(listed, since, unsearchedOf);
        }
      }
    });

    return newSearch;
  };

  const tick = async () => {
    await moveAlong();
    await searchNew();
  };

  const missingOf = async (found: Found): Promise<RequestItemRecord[]> => {
    const fetching = [];

    for (const item of found.items) {
      const profile = await versionProfileOf(found.request, item.versionProfileId);

      if (
        item.isFollowed &&
        (item.state === "wanted" || isUpgradable(profile, item, found.request))
      ) {
        fetching.push(item);
      }
    }

    return fetching;
  };

  let sweeping: Promise<MissingSearch> | null = null;

  const sweep = async (): Promise<MissingSearch> => {
    const startedAt = at();
    const since = new Map(changes);
    let searched = 0;

    for (const listed of await searchedByItself()) {
      if (
        (await missingOf(listed)).length > 0 &&
        (await inLane("searching", () => searchFor(listed, since, missingOf)))
      ) {
        searched += 1;
      }
    }

    print(`Searched again for ${searched.toString()} requests still missing something.`);

    return { searched, startedAt };
  };

  const searchMissing = (): Promise<MissingSearch> => {
    sweeping ??= sweep().finally(() => {
      sweeping = null;
    });

    return sweeping;
  };

  const feedFetchingOf = async (found: Found) => {
    const byVersion = new Map(
      await Promise.all(
        [...new Set(found.items.map((item) => item.versionProfileId ?? null))].map(
          async (version) => [version, await versionProfileOf(found.request, version)] as const,
        ),
      ),
    );

    return (item: RequestItemRecord) => {
      const profile = byVersion.get(item.versionProfileId ?? null);

      return (
        item.isFollowed &&
        (item.state === "wanted" ||
          (found.request.kind === "series" && item.state === "waiting" && item.season !== null) ||
          (profile !== undefined && isUpgradable(profile, item, found.request)))
      );
    };
  };

  const pollFeeds = () =>
    inLane("searching", async () => {
      const since = new Map(changes);
      const listed = await searchedByItself();
      const wanting = [];

      for (const found of listed) {
        if (found.items.some(await feedFetchingOf(found))) {
          wanting.push(found);
        }
      }

      if (wanting.length === 0) {
        return;
      }

      const kept = await indexers.list();
      const amongEach = wanting.map((one) => indexersFor(one.request, kept));
      const outcome = await indexers.search({ query: "", mode: "search" }, null, {
        among: amongEach.some((ids) => ids === undefined)
          ? undefined
          : [...new Set(amongEach.flatMap((ids) => ids ?? []))],
      });

      for (const one of wanting) {
        await holding(one.request.id, async () => {
          const found = await asNow(one, since);

          if (found === null || !isSearchedByItself(found.request)) {
            return;
          }

          const among = indexersFor(found.request, kept);
          const fetched = await fetchFrom(
            found,
            among === undefined
              ? outcome.releases
              : outcome.releases.filter((release) => among.includes(release.indexerId)),
            await feedFetchingOf(found),
          );

          if (fetched.isSent) {
            await note(
              found.request,
              toMessage("requests.mediaRequests.requestWorker.amongTheNewestReleasesSaid", {
                said: fetched.said,
              }),
            );
          }
        });
      }
    });

  const find = async (id: string): Promise<Found | null> => {
    const request = await requests.find(id);

    return request === null
      ? null
      : { request, items: (await items.list()).filter((item) => item.requestId === id) };
  };

  /**
   * A request as it is now: as it was listed, unless something has been done to it since, when it
   * is read again.
   *
   * @param listed - The request as it was listed.
   * @param since - How many times each request had been changed when it was listed.
   * @returns The request as it is now, or null once it is gone.
   */
  const asNow = (listed: Found, since: ReadonlyMap<string, number>): Promise<Found | null> =>
    changes.get(listed.request.id) === since.get(listed.request.id)
      ? Promise.resolve(listed)
      : find(listed.request.id);

  /**
   * Does a step to each request in turn, holding each while it is done, on the request as it is by
   * then and only while it is still one the step is for.
   *
   * @param listing - The requests to do it to, as they are now.
   * @param isStill - Whether a request is still one to do it to.
   * @param step - What to do to each.
   */
  const eachHeld = async (
    listing: () => Promise<Found[]>,
    isStill: (request: MediaRequestRecord) => boolean,
    step: (found: Found) => Promise<void>,
  ) => {
    const since = new Map(changes);

    for (const listed of await listing()) {
      await holding(listed.request.id, async () => {
        const found = await asNow(listed, since);

        if (found !== null && isStill(found.request)) {
          await step(found);
        }
      });
    }
  };

  const quietly = (work: () => Promise<void>): Promise<void> =>
    work().then(
      () => undefined,
      () => undefined,
    );

  const searchesByHand = (
    request: MediaRequestRecord,
    seasons: readonly number[],
    scope: SearchScope | null = null,
  ): ReleaseSearch[] => {
    const query = queryTitleOf(request.title);
    const artist = queryTitleOf(request.artistName ?? request.title);

    switch (request.kind) {
      case "film":
        return [
          {
            query: searchTitleOf(request),
            mode: "movie",
            ...(request.tmdbId === null ? {} : { tmdbId: request.tmdbId }),
            ...(request.imdbId === null ? {} : { imdbId: request.imdbId }),
          },
        ];
      case "series": {
        const ids = {
          ...(request.tvdbId === null ? {} : { tvdbId: request.tvdbId }),
          ...(request.imdbId === null ? {} : { imdbId: request.imdbId }),
        };

        if (scope !== null) {
          return [
            {
              query,
              mode: "tv",
              season: scope.season,
              ...(scope.episode === null ? {} : { episode: scope.episode }),
              ...ids,
            },
          ];
        }

        return [
          { query, mode: "tv", ...ids },
          ...seasons.map((season) => ({ query, mode: "tv" as const, season, ...ids })),
        ];
      }
      case "artist":
        return [{ query: artist, mode: "music", artist }];
      case "album":
        return [{ query: `${artist} ${query}`, mode: "music", artist, album: query }];
      case "song": {
        const album = queryTitleOf(request.song?.album ?? request.title);

        return [
          { query: `${artist} ${query}`, mode: "music", artist, album, track: query },
          { query: `${artist} ${album}`, mode: "music", artist, album },
        ];
      }
      case "book": {
        const series = seriesOfBook(request);
        const isHeard = (request.bookFormats ?? []).includes("audiobook");

        return [
          request.artistName === null ? query : `${query} ${artist}`,
          ...(series === null ? [] : [queryTitleOf(series)]),
        ].flatMap((asked): ReleaseSearch[] => [
          { query: asked, mode: "book" },
          ...(isHeard
            ? [
                {
                  query: asked,
                  mode: "search" as const,
                  categories: [...BOOK_CATEGORIES.audiobook],
                },
              ]
            : []),
        ]);
      }
      case "bookSeries":
        return [];
    }
  };

  const animeSearchesByHand = (
    request: MediaRequestRecord,
    anime: AnimeFacts,
    scoped: readonly RequestItemRecord[],
  ): ReleaseSearch[] => {
    const planned = planAnimeSearches(request, anime, scoped, scoped, today()).flatMap((plan) => [
      plan,
      ...(plan.fallback ?? []),
    ]);
    const searches = planned.flatMap((plan) =>
      (plan.queries ?? [plan.search.query ?? request.title]).map((query) => ({
        ...plan.search,
        query,
      })),
    );

    return searches
      .filter(
        (search, at) =>
          searches.findIndex((other) => JSON.stringify(other) === JSON.stringify(search)) === at,
      )
      .slice(0, MOST_SEARCHED_BY_HAND);
  };

  const releasesOf = async (
    found: Found,
    blockedList: readonly BlockedReleaseRecord[],
    scope: SearchScope | null = null,
    chosen: readonly string[] | null = null,
    typed: string | null = null,
  ): Promise<ReleaseSearchOutcome> => {
    const { request } = found;
    const among = indexersFor(request, await indexers.list(), chosen);
    const seasons = [
      ...new Set(found.items.flatMap((item) => (item.season === null ? [] : [item.season]))),
    ];
    const anime = request.kind === "series" ? (request.anime ?? null) : null;
    const searches: ReleaseSearch[] =
      typed !== null
        ? [{ query: typed, mode: "search" }]
        : anime === null
          ? searchesByHand(request, seasons, scope)
          : animeSearchesByHand(request, anime, found.items);
    const outcomes = await Promise.all(
      searches.map((search) => indexers.search(search, null, { among, isUrgent: true })),
    );
    const releases = [
      ...new Map(
        outcomes.flatMap((outcome) => outcome.releases).map((one) => [one.id, one]),
      ).values(),
    ];
    const reports = new Map<string, IndexerSearchReport>();

    for (const report of outcomes.flatMap((outcome) => outcome.indexers)) {
      const kept = reports.get(report.indexerId);
      const telling = kept !== undefined && kept.problem !== null ? kept : report;

      reports.set(report.indexerId, {
        ...report,
        found: (kept?.found ?? 0) + report.found,
        tookMs: Math.max(kept?.tookMs ?? 0, report.tookMs),
        problem: telling.problem,
        problemCode: telling.problemCode,
      });
    }

    const judged = judgeForRequest({
      request,
      items: found.items,
      releases,
      profile: await profileFor(request),
      blocked: blockedList,
      priorities: await priorities(),
      isFetching: (item) => item.state !== "filing",
      keepsTheUnnamed: true,
      takes: await protocolsTaken(),
      downloading: await downloadingForOthers(request.id),
    });

    return {
      releases: judged.releases,
      indexers: [...reports.values()],
      judgements: judged.judgements,
      pickedId: judged.pickedId,
    };
  };

  const repeat = (name: string, work: () => Promise<void>, everyMs: number, firstMs = everyMs) => {
    const next = (afterMs: number) => {
      cancels.set(
        name,
        schedule(() => {
          void quietly(work).then(() => {
            if (isRunning) {
              next(everyMs);
            }
          });
        }, afterMs),
      );
    };

    next(firstMs);
  };

  /**
   * What a filed copy is remembered as, for judging later whether to upgrade it: its file's own
   * name, which says what it was found to be, where that name says its resolution, and otherwise the
   * release it came from.
   *
   * @param path - Where it was filed.
   * @param releaseTitle - The release it came from.
   * @returns The name to judge it by.
   */
  const filedAs = (path: string, releaseTitle: string | null): string | null => {
    const named = basename(path, extname(path));

    return parseReleaseName(named).resolution === null ? releaseTitle : named;
  };

  /**
   * What a filed copy scores, judged as a release would be but by the name it was filed under,
   * which says what it was found to be, so a better release is weighed against the copy on disk
   * rather than against what the title it came under claimed.
   *
   * @param filedTitle - The name it was filed under.
   * @param download - The download it came from, for its size and where it was found.
   * @param request - What was asked for.
   * @param episodes - How many of the request's films or episodes the download held.
   * @returns Its score.
   */
  const scoreOfFiled = async (
    filedTitle: string,
    download: SentDownloadRecord,
    request: MediaRequestRecord,
    episodes: number,
  ): Promise<number> =>
    judgeRelease(
      {
        id: filedTitle,
        title: filedTitle,
        indexerId: "",
        indexerName: download.indexerName ?? "",
        protocol: download.protocol,
        sizeBytes: download.sizeBytes,
        seeders: null,
        leechers: null,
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
      },
      parseReleaseName(filedTitle),
      await profileFor(request),
      request.runtimeMinutes ?? undefined,
      episodes,
    ).score;

  /**
   * How a request's films and episodes are judged as they are filed, by what each video is found to
   * be rather than what its release was called. A release picked by hand is left as it was picked.
   *
   * @param request - What was asked for.
   * @param filing - The films or episodes being filed from one download.
   * @returns Why a video is refused, or nothing where it is what was asked for.
   */
  const refusalsFor = async (
    request: MediaRequestRecord,
    filing: readonly RequestItemRecord[],
  ): Promise<(found: Partial<ParsedRelease>) => Message | null> => {
    if (request.isPickedByHand || filing.some((item) => item.isPickedByHand)) {
      return () => null;
    }

    const profile = await profileFor(request);

    return (found) => {
      const refused = qualityRefusedBy(found, profile);

      return refused === null
        ? null
        : toMessage("requests.mediaRequests.requestWorker.notTakenByProfile", {
            quality: QUALITY_LABELS[refused],
          });
    };
  };

  /**
   * Points a series' episodes at a torrent by what its files turn out to hold rather than what its
   * name said: every episode still wanted that one of its videos numbers is fetched from it too, as
   * is every one still waiting for its air date, since a season a streamer put out at once is packed
   * whole while the catalogue lists it as airing weekly, and
   * any it was chosen for but holds no video of is let go to be searched for again, remembered as
   * missing from it so it is never chosen for them again. Where it holds nothing still wanted, it
   * is refused. Videos of episodes already in the library, or on their way in another download, are
   * left out of a torrent from a public indexer; a private or semi-private tracker's is fetched
   * whole, to be seeded as it asks. Where no video's name numbers an episode, nothing is changed,
   * as what it holds cannot be told; nor where somebody picked it by hand and its videos' names
   * leave out an episode they picked it for, as they may know what it holds better than its names
   * do.
   *
   * @param download - The download.
   * @param request - The series it was sent for.
   * @param videos - The names of the videos it holds.
   * @param isPickedByHand - Whether somebody picked it by hand.
   * @returns Why it is not wanted, and which videos to leave out.
   */
  const followTheFiles = async (
    download: Pick<SentDownloadRecord, "id" | "title" | "protocol" | "remoteId">,
    request: MediaRequestRecord,
    videos: readonly string[],
    isPickedByHand: boolean,
  ): Promise<FilesJudged> => {
    const episodes = (await items.list()).filter(
      (item) => item.requestId === request.id && item.season !== null && item.episode !== null,
    );
    const claimed = episodes.filter((item) => item.downloadId === download.id);
    const [first] = claimed;

    if (first === undefined) {
      return NOTHING_JUDGED;
    }

    const version = first.versionProfileId ?? null;
    const readable = episodes
      .filter((item) => (item.versionProfileId ?? null) === version)
      .map((item) => ({ ...item, releaseTitle: download.title }));
    const heldBy = new Map(
      videos.map((video) => [video, episodesOfVideo(video, request, readable)] as const),
    );
    const held = new Set([...heldBy.values()].flat().map((item) => item.id));

    if (held.size === 0) {
      return NOTHING_JUDGED;
    }

    const release = { title: download.title, infoHash: hashOfDownload(download) };
    const missing = claimed.filter((item) => !held.has(item.id));

    if (isPickedByHand && missing.length > 0) {
      return NOTHING_JUDGED;
    }

    const keeping = claimed.filter((item) => held.has(item.id));
    const taking = episodes.filter(
      (item) =>
        held.has(item.id) &&
        item.downloadId === null &&
        (item.state === "wanted" || item.state === "waiting") &&
        item.isFollowed &&
        (item.versionProfileId ?? null) === version,
    );

    if (keeping.length === 0 && taking.length === 0) {
      for (const item of missing) {
        await update(item, { missingFrom: missingFromToo(item, release) });
      }

      return {
        refusal: toMessage("requests.mediaRequests.itsFilesHoldNoEpisodeWanted"),
        skipping: [],
      };
    }

    for (const item of missing) {
      await update(item, {
        ...letGo(item, toMessage("requests.mediaRequests.requestWorker.itIsNotInTheReleasesFiles")),
        missingFrom: missingFromToo(item, release),
      });
    }

    for (const item of taking) {
      await update(item, {
        state: "downloading",
        problem: null,
        releaseTitle: first.releaseTitle,
        indexerId: first.indexerId,
        downloadId: download.id,
        score: first.score,
        attempts: 0,
        isPickedByHand: first.isPickedByHand,
        lastSearchedAt: at(),
      });
    }

    if (taking.length > 0) {
      await note(
        request,
        toMessage("requests.mediaRequests.requestWorker.itsFilesHoldMoreWanted", {
          title: download.title,
          count: taking.length,
        }),
      );
    }

    if (missing.length > 0) {
      await note(
        request,
        toMessage("requests.mediaRequests.requestWorker.itsFilesLackSomeChosen", {
          title: download.title,
          count: missing.length,
        }),
      );
    }

    const fetching = new Set([...keeping, ...taking].map((item) => item.id));
    const isPublic =
      (await indexers.list()).find((indexer) => indexer.id === first.indexerId)?.privacy ===
      "public";

    return {
      refusal: null,
      skipping: isPublic
        ? videos.filter((video) => {
            const its = heldBy.get(video) ?? [];

            return (
              its.length > 0 &&
              its.every(
                (item) =>
                  !fetching.has(item.id) &&
                  (item.state === "available" ||
                    item.state === "filed" ||
                    !item.isFollowed ||
                    item.downloadId !== null),
              )
            );
          })
        : [],
    };
  };

  /**
   * Whether the videos a download turned out to hold are what its request asked for, judged by their
   * own names against the request's profile, so a release whose title said more than its files do
   * is thrown out and the next best looked for, and a series' episodes pointed at it by what its
   * videos number. A song fetched in its album from a public indexer keeps only its own track,
   * where the tracks' names say which it is, and the tracks of every other song fetched in the same
   * torrent, which are let back in where an earlier look left them out; its place on the album only
   * counts where the torrent is that album, not the song's single. One from a private tracker is
   * fetched whole, so it can be seeded. A release somebody picked by hand is left as they picked it in quality. Asked
   * while a release is still being sent, before its request knows which download it became, or
   * while anything else is being done to the series, it says so by failing, so the question is
   * asked again rather than answered wrongly or kept waiting.
   *
   * @param download - The download, once its client can list what it holds.
   * @param videos - The names of the videos it holds.
   * @param tracks - The names of the music's tracks it holds.
   * @returns Why it is not wanted, and which videos or tracks to leave out.
   */
  const judgeFiles = async (
    download: Pick<SentDownloadRecord, "id" | "title" | "protocol" | "remoteId">,
    videos: readonly string[],
    tracks: readonly string[] = [],
  ): Promise<FilesJudged> => {
    const all = await items.list();
    const held = all.find((item) => item.downloadId === download.id);

    if (held === undefined && all.some((item) => item.state === "chosen")) {
      throw new Error("It is not yet known which request it was sent for");
    }

    const request = held === undefined ? null : await requests.find(held.requestId);

    if (request === null) {
      return NOTHING_JUDGED;
    }

    if (request.kind === "song") {
      const isPublic =
        (await indexers.list()).find((indexer) => indexer.id === held?.indexerId)?.privacy ===
        "public";
      const sharing = all.filter((item) => item.downloadId === download.id);
      const askers = await Promise.all(
        sharing.map(async (item) => ({ item, asker: await requests.find(item.requestId) })),
      );
      const skips = askers.map(({ item, asker }) =>
        asker?.kind === "song"
          ? tracksBesideSong(tracks, {
              title: item.title,
              place: isTheAlbum(asker, download.title) ? (asker.song?.place ?? null) : null,
            })
          : [],
      );
      const skipping = isPublic
        ? tracks.filter((track) => skips.every((skip) => skip.includes(track)))
        : [];

      return {
        refusal: null,
        skipping,
        letting: tracks.filter((track) => !skipping.includes(track)),
      };
    }

    const isPickedByHand = request.isPickedByHand || held?.isPickedByHand === true;
    const refusal = isPickedByHand ? null : whatTheFilesSay(videos, await profileFor(request));

    if (refusal !== null || request.kind !== "series") {
      return { refusal, skipping: [] };
    }

    if (waiting.has(request.id)) {
      throw new Error("Its request is busy, so its files are looked at next time");
    }

    return holding(request.id, () => followTheFiles(download, request, videos, isPickedByHand));
  };

  /**
   * Keeps a film picked by hand as a further version beside the one it has, under the first profile
   * in order that takes it — other than the film's own and any it is kept in already — so it is
   * judged and upgraded as that profile says. Nothing takes it where no other profile would.
   *
   * @param found - The film's request and what it waits for.
   * @param picked - The release picked.
   * @returns The request with the version added last, or why it could not be kept.
   */
  const alongside = async (
    found: Found,
    picked: Release,
  ): Promise<Found | { refused: Message }> => {
    const { request } = found;
    const current = await profileFor(request);
    const parsed = parseReleaseName(picked.title);
    const taking = (await profiles.list())
      .filter(
        (profile) =>
          profile.kind === "video" &&
          profile.id !== current.id &&
          !(request.versions ?? []).includes(profile.id),
      )
      .toSorted((left, right) => left.position - right.position)
      .find((profile) => !judgeRelease(picked, parsed, profile).isRejected);

    if (request.kind !== "film" || taking === undefined) {
      return {
        refused: toMessage("requests.mediaRequests.requestWorker.noOtherProfileTakesIt"),
      };
    }

    await requests.update(request.id, {
      versions: [...(request.versions ?? []), taking.id],
      updatedAt: at(),
    });

    const [first] = found.items;
    const version = itemFromDraft(
      {
        musicBrainzId: null,
        season: null,
        episode: null,
        versionProfileId: taking.id,
        title: first?.title ?? request.title,
        airDate: first?.airDate ?? null,
        state: "waiting",
      },
      randomUUID(),
      request.id,
      at(),
    );

    await items.insert(version);

    const after = await find(request.id);

    return after === null
      ? { refused: toMessage("requests.mediaRequests.requestWorker.noOtherProfileTakesIt") }
      : {
          request: after.request,
          items: [...after.items.filter((item) => item.id !== version.id), version],
        };
  };

  /**
   * Stops whatever is downloading for the films or episodes a release picked by hand will fetch
   * instead, deleting what it had and blocking it for the request so nothing picks it again. Anything
   * else a stopped download held goes back to being wanted.
   *
   * @param found - The request and everything it waits for.
   * @param replacing - What the picked release will fetch.
   * @param picked - The release picked.
   */
  const replaceDownloadsOf = async (
    found: Found,
    replacing: readonly RequestItemRecord[],
    picked: Release,
  ) => {
    const stopping = [
      ...new Set(
        replacing.flatMap((item) =>
          item.downloadId !== null && (item.state === "downloading" || item.state === "chosen")
            ? [item.downloadId]
            : [],
        ),
      ),
    ];
    const reason = toMessage("requests.mediaRequests.requestWorker.replacedByTitlePickedByHand", {
      title: picked.title,
    });

    for (const downloadId of stopping) {
      const download = await downloads.find(downloadId);
      const held = found.items.filter((item) => item.downloadId === downloadId);

      if (download !== null) {
        await block(
          found.request.id,
          download.title,
          held[0]?.indexerId ?? null,
          reason,
          hashOfDownload(download),
        );
      }

      await queue.remove(downloadId, true).catch(() => false);

      for (const item of held) {
        await update(item, letGo(item, reason));
      }

      await note(
        found.request,
        toMessage("requests.mediaRequests.requestWorker.stoppedTitleForAReleasePicked", {
          title: download?.title ?? picked.title,
        }),
      );
    }
  };

  const nudge = (): void => {
    cancels.get("nudge")?.();
    cancels.set(
      "nudge",
      schedule(() => {
        void quietly(tick);
      }, NUDGE_AFTER_MS),
    );
  };

  const worker = {
    tick,

    judgeFiles,

    searchMissing,

    pollFeeds,

    unfinishedDownloadsOf: async (id: string): Promise<string[]> => [
      ...new Set(
        (await items.list()).flatMap((item) =>
          item.requestId === id &&
          item.downloadId !== null &&
          (item.state === "chosen" || item.state === "downloading" || item.state === "filing")
            ? [item.downloadId]
            : [],
        ),
      ),
    ],

    dropDownloads: (downloadIds: readonly string[]): Promise<number> =>
      inLane("filing", async () => {
        for (const downloadId of downloadIds) {
          await queue.remove(downloadId, true).catch(() => false);
        }

        return downloadIds.length;
      }),

    stopDownload: (
      id: string,
      downloadId: string,
      stopping: { next: DownloadStopNext; isDeletingFiles: boolean },
    ): Promise<MediaRequest | null> =>
      holding(id, async () => {
        const found = await find(id);
        const held = found?.items.filter((item) => item.downloadId === downloadId) ?? [];

        if (found === null || held.length === 0) {
          return null;
        }

        const download = await downloads.find(downloadId);
        const reason = toMessage("requests.mediaRequests.requestWorker.stoppedByAnAdmin");

        if (download !== null && stopping.next !== "nothing") {
          await block(
            id,
            download.title,
            held[0]?.indexerId ?? null,
            reason,
            hashOfDownload(download),
          );
        }

        await queue.remove(downloadId, stopping.isDeletingFiles).catch(() => false);

        for (const item of held) {
          await update(item, {
            ...letGo(item, reason),
            ...(stopping.next === "another" ? {} : { lastSearchedAt: at() }),
            ...(stopping.next === "nothing" ? { isFollowed: false } : {}),
          });
        }

        await note(
          found.request,
          toMessage(
            stopping.next === "another"
              ? "requests.mediaRequests.requestWorker.stoppedTitleAndLookingForAnother"
              : stopping.next === "byHand"
                ? "requests.mediaRequests.requestWorker.stoppedTitleForAPickByHand"
                : "requests.mediaRequests.requestWorker.stoppedTitleAndStoppedGetting",
            { title: download?.title ?? held[0]?.releaseTitle ?? "" },
          ),
        );

        const after = await find(id);

        return after === null ? null : showMediaRequest(after.request, after.items);
      }),

    blockDownload: async (downloadId: string): Promise<number> => {
      const download = await downloads.find(downloadId);
      const held = (await items.list()).filter((item) => item.downloadId === downloadId);
      const requestIds = [...new Set(held.map((item) => item.requestId))];

      for (const requestId of requestIds) {
        await block(
          requestId,
          download?.title ??
            held.find((item) => item.requestId === requestId)?.releaseTitle ??
            null,
          held.find((item) => item.requestId === requestId)?.indexerId ?? null,
          toMessage("requests.mediaRequests.requestWorker.removedFromTheDownloads"),
          download === null ? null : hashOfDownload(download),
        );
      }

      return requestIds.length;
    },

    deleteFiled: (id: string): Promise<string[]> =>
      holding(id, async () => {
        const filed = (await items.list()).filter(
          (item) => item.requestId === id && item.filePath !== null,
        );
        const folders = new Set<string>();

        for (const item of filed) {
          if (item.filePath !== null) {
            await deleteFiledPath(item.filePath);
            folders.add(dirname(item.filePath));
          }
        }

        return [...folders];
      }),

    blockedFor,

    unblock: async (id: string): Promise<boolean> => {
      const block = await blocked.find(id);

      if (block === null) {
        return false;
      }

      for (const item of await items.list()) {
        if (
          item.requestId === block.requestId &&
          isMissingFrom(item, block.title, block.infoHash)
        ) {
          await update(item, {
            missingFrom: (item.missingFrom ?? []).filter(
              (one) => !isMissingFrom({ missingFrom: [one] }, block.title, block.infoHash),
            ),
          });
        }
      }

      return blocked.remove(id);
    },

    releasesFor: async (
      id: string,
      scope: SearchScope | null = null,
      chosen: readonly string[] | null = null,
      typed: string | null = null,
    ): Promise<ReleaseSearchOutcome | null> => {
      const found = await find(id);

      if (found === null) {
        return null;
      }

      if (scope === null) {
        return releasesOf(found, await blockedFor(id), null, chosen, typed);
      }

      const isAnime = (found.request.anime ?? null) !== null;
      const scoped = found.items.filter((item) => isItemInScope(item, scope, isAnime));
      const outcome = await releasesOf(
        { ...found, items: scoped },
        await blockedFor(id),
        scope,
        chosen,
        typed,
      );

      if (scope.episode !== null) {
        return outcome;
      }

      const releases = outcome.releases.filter((release) => {
        if (isAnime) {
          const judged = outcome.judgements.find((one) => one.releaseId === release.id);

          return judged !== undefined && (judged.holds === undefined || judged.holds.length > 1);
        }

        const parsed = parseReleaseName(release.title);

        return parsed.episodes.length === 0 && parsed.seasons.includes(scope.season);
      });
      const kept = new Set(releases.map((release) => release.id));

      return {
        ...outcome,
        releases,
        judgements: outcome.judgements.filter((judged) => kept.has(judged.releaseId)),
        pickedId: outcome.pickedId !== null && kept.has(outcome.pickedId) ? outcome.pickedId : null,
      };
    },

    releasesForDraft: (asked: MediaRequestDraft): Promise<ReleaseSearchOutcome> => {
      const draft = MediaRequestDraftSchema.parse(asked);
      const request = recordFromDraft(draft, randomUUID(), at());

      return releasesOf(
        {
          request,
          items: syncItems(request, draft.catalogue, [], "digital", draft.held?.episodes ?? [])
            .add.filter((one) => one.state === "waiting")
            .map((one) => ({
              ...itemFromDraft(one, randomUUID(), request.id, at()),
              state: "wanted",
            })),
        },
        [],
      );
    },

    pick: (
      id: string,
      picked: Release,
      keepsBoth = false,
      numbering: AnimeNumbering | null = null,
    ): Promise<MediaRequest | { refused: Message } | null> =>
      holding(id, async () => {
        const kept = await find(id);

        if (kept === null) {
          return null;
        }

        if (kept.request.handOff !== null) {
          return {
            refused: toMessage("requests.mediaRequests.requestWorker.itIsHandedToAConnectedApp"),
          };
        }

        const beside = keepsBoth ? await alongside(kept, picked) : null;

        if (beside !== null && "refused" in beside) {
          return beside;
        }

        const found = beside ?? kept;

        const [version] = beside === null ? [] : found.items.slice(-1);
        const judged = judgeForRequest({
          request: found.request,
          items: version === undefined ? found.items : [version],
          releases: [picked],
          profile:
            version === undefined
              ? await profileFor(found.request)
              : await versionProfileOf(found.request, version.versionProfileId ?? null),
          blocked: [],
          priorities: new Map(),
          isFetching: (item) => item.state !== "filing",
          isTitleChecked: false,
          isMissingHeeded: false,
          numbering,
        });

        if (judged.unsettled.has(picked.id)) {
          await keepQuestions(found.request, [picked], judged.unsettled);

          return {
            refused: toMessage("requests.mediaRequests.judgeForRequest.whichEpisodeIsThis"),
          };
        }

        const holding = judged.holding.get(picked.id) ?? [];

        if (holding.length > 0) {
          await replaceDownloadsOf(found, holding, picked);
        }

        if (holding.length > 0 && found.request.approval !== "approved") {
          await requests.update(id, {
            approval: "approved",
            refusedBecause: null,
            updatedAt: at(),
          });
        }

        if (holding.length === 0) {
          return {
            refused:
              found.request.kind === "film"
                ? toMessage("requests.mediaRequests.requestWorker.theFilmIsOnItsWay")
                : toMessage(
                    isMusicRequest(found.request.kind)
                      ? "requests.mediaRequests.releaseHoldsNoAlbumWaited"
                      : "requests.mediaRequests.releaseHoldsNoEpisodeWaited",
                  ),
          };
        }

        const problem = await send(
          found.request,
          picked,
          holding,
          judged.judgements[0]?.score ?? 0,
          true,
        );

        if (problem !== null) {
          return { refused: problem.refused };
        }

        await note(
          found.request,
          toMessage("requests.mediaRequests.requestWorker.titleWasPickedByHand", {
            title: picked.title,
          }),
        );

        const after = await find(id);

        return after === null ? null : showMediaRequest(after.request, after.items);
      }),

    answer: async (
      id: string,
      questionId: string,
      answered: AnimeAnswer,
    ): Promise<MediaRequest | { refused: Message } | null> => {
      const { numbering, isRemembered } = AnimeAnswerSchema.parse(answered);
      const question = await holding(id, async () => {
        const kept = await requests.find(id);
        const asked = kept?.animeQuestions?.find((one) => one.id === questionId);

        if (kept === null || asked === undefined) {
          return null;
        }

        await requests.update(id, {
          animeQuestions: (kept.animeQuestions ?? []).filter((one) => one.id !== questionId),
          ...(isRemembered && asked.group !== null
            ? { numberingByGroup: { ...kept.numberingByGroup, [asked.group]: numbering } }
            : {}),
          updatedAt: at(),
        });

        if (isRemembered && asked.group !== null) {
          await note(
            kept,
            toMessage("requests.mediaRequests.requestWorker.groupNumbersItsReleases", {
              group: asked.group,
            }),
          );
        }

        return asked;
      });

      return question === null ? null : worker.pick(id, question.release, false, numbering);
    },

    stopSearch: (id: string): boolean => {
      if (!searchesUnderWay.has(id)) {
        return false;
      }

      stopping.add(id);

      return true;
    },

    dismiss: (id: string, questionId: string): Promise<MediaRequest | null> =>
      holding(id, async () => {
        const kept = await find(id);

        if (kept === null) {
          return null;
        }

        await requests.update(id, {
          animeQuestions: (kept.request.animeQuestions ?? []).filter(
            (one) => one.id !== questionId,
          ),
          updatedAt: at(),
        });

        const after = await find(id);

        return after === null ? null : showMediaRequest(after.request, after.items);
      }),

    fileNow: async (
      id: string,
      library: { id: string; path: string } | null,
    ): Promise<SentDownloadRecord | "noLibrary" | "notGoingAhead" | null> => {
      const download = await downloads.find(id);

      if (download === null) {
        return null;
      }

      const held = (await items.list()).filter((item) => item.downloadId === id);

      if (held.length === 0 && library === null) {
        return "noLibrary";
      }

      if (held.length > 0) {
        const going = new Set((await approved()).map((found) => found.request.id));

        if (!held.some((item) => going.has(item.requestId))) {
          return "notGoingAhead";
        }
      }

      if (held.length === 0 && library !== null) {
        await targets(id, () =>
          downloads.update(id, {
            libraryId: library.id,
            libraryPath: library.path,
            filedInto: null,
            isUnneeded: false,
            filingProblem: null,
            filingProblemCode: null,
            filingAttempts: 0,
            updatedAt: at(),
          }),
        );
      }

      const givenUp = held.filter(
        (item) =>
          item.state === "failed" && download.state === "done" && download.filedInto === null,
      );

      for (const item of givenUp) {
        await update(item, { state: "filing", attempts: 0 });
      }

      board.ask(id);
      nudge();

      return downloads.find(id);
    },

    nudge,

    start: async (): Promise<void> => {
      for (const item of await items.list()) {
        if (item.state === "searching" || item.state === "chosen") {
          await update(item, { state: "wanted", lastSearchedAt: null });
        }
      }

      isRunning = true;
      repeat(
        "tick",
        async () => {
          await moveAlong();
          void quietly(searchNew);
        },
        tickEveryMs,
        0,
      );
      repeat(
        "missing",
        async () => {
          await searchMissing();
        },
        missingEveryMs,
        firstMissingAfterMs,
      );
      repeat("feeds", pollFeeds, feedsEveryMs);
    },

    stop: (): void => {
      isRunning = false;

      for (const cancel of cancels.values()) {
        cancel();
      }

      cancels.clear();
    },
  };

  return worker;
};

type RequestWorker = ReturnType<typeof createRequestWorker>;

export type { RequestWorker };

export { createRequestWorker };
