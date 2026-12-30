import { isSingleMagnetLink } from "@ValenceRequests/indexers/isSingleMagnetLink";
import type { Message } from "@ValenceI18n/MessageSchema";
import { t } from "@ValenceI18n/t";
import { toMessage } from "@ValenceI18n/toMessage";
import type { FilesJudged } from "@ValenceRequests/downloads/FilesJudged";
import type { FilingBoard } from "@ValenceRequests/downloads/FilingBoard";
import { NOTHING_JUDGED } from "@ValenceRequests/downloads/NOTHING_JUDGED";
import { randomUUID } from "node:crypto";
import { categoryKindOf } from "@ValenceContracts/functions/categoryKindOf";
import { protocolOfClient } from "@ValenceContracts/functions/protocolOfClient";
import { ReleaseSendSchema } from "@ValenceContracts/schemas/DownloadQueue";
import { DownloadClientFailure } from "@ValenceRequests/downloads/DownloadClientFailure";
import { sortTorrentFiles } from "@ValenceRequests/downloads/sortTorrentFiles";
import { IndexerFailure } from "@ValenceRequests/indexers/IndexerFailure";
import { waitThenRun } from "@ValenceRequests/timing/waitThenRun";
import { hasSeededEnough } from "@ValenceRequests/downloads/hasSeededEnough";
import { removesByDefault, seedingRuleFor } from "@ValenceRequests/downloads/seedingRuleFor";
import type { NotSent } from "@ValenceRequests/downloads/NotSent";
import type { ProblemCode } from "@ValenceContracts/schemas/ProblemCode";
import type {
  DownloadQueue,
  DownloadStreamFrame,
  QueuedDownload,
  QueuedDownloadState,
  ReleaseSend,
} from "@ValenceContracts/schemas/DownloadQueue";
import type {
  ClientItem,
  DownloadClientAdapter,
} from "@ValenceRequests/downloads/DownloadClientAdapter";
import type { DownloadClientRecord } from "@ValenceRequests/downloads/DownloadClientRecord";
import type { DownloadClientService } from "@ValenceRequests/downloads/createDownloadClientService";
import type { EventStore } from "@ValenceRequests/events/EventStore";
import type {
  SentDownloadRecord,
  SentDownloadStore,
} from "@ValenceRequests/downloads/SentDownloadRecord";
import type { ReleaseFile } from "@ValenceRequests/indexers/ReleaseFile";
import type { Schedule } from "@ValenceRequests/timing/Schedule";
import type { Indexer } from "@ValenceContracts/schemas/Indexer";
import type { TorrentLayout } from "@ValenceRequests/downloads/TorrentLayout";

type CreateDownloadQueueOptions = {
  clients: Pick<DownloadClientService, "records" | "adapterOf">;
  downloads: SentDownloadStore;
  events: EventStore;
  indexers?: { records: () => Promise<SeedingIndexer[]> };
  fetchRelease: (indexerId: string, url: string) => Promise<ReleaseFile | null>;
  judgeFiles?: (
    record: SentDownloadRecord,
    videos: readonly string[],
    tracks: readonly string[],
  ) => Promise<FilesJudged>;
  refusesUnknownFiles?: () => Promise<boolean>;
  now?: () => Date;
  schedule?: Schedule;
  watchedEveryMs?: number;
  idleEveryMs?: number;
  board?: Pick<FilingBoard, "stateOf" | "progressOf">;
};

type SeedingIndexer = Pick<
  Indexer,
  "id" | "name" | "privacy" | "removesWhenDone" | "seedSeconds" | "seedRatio"
>;

type Live = Pick<
  ClientItem,
  | "phase"
  | "sharerQueue"
  | "progress"
  | "doneBytes"
  | "downloadBytesPerSecond"
  | "uploadBytesPerSecond"
  | "secondsLeft"
  | "seeds"
  | "peers"
>;

type ClientReading = {
  isReachable: boolean;
  problem: Message | null;
  problemCode: ProblemCode | null;
  downloadBytesPerSecond: number | null;
  uploadBytesPerSecond: number | null;
  checkedAt: string;
};

const WATCHED_EVERY_MS = 2000;

const IDLE_EVERY_MS = 30_000;

const UNASKABLE = toMessage("common.theClientCouldNotBeAsked");

const PROGRESS_WORTH_KEEPING = 0.01;

const MISSING_AFTER_MS = 60_000;

const FILES_CHECKED_WHILE: ReadonlySet<QueuedDownloadState> = new Set([
  "queued",
  "downloading",
  "stalled",
  "paused",
]);

const NOTHING_LIVE: Omit<Live, "progress" | "doneBytes"> = {
  phase: null,
  downloadBytesPerSecond: null,
  uploadBytesPerSecond: null,
  secondsLeft: null,
  seeds: null,
  peers: null,
};

/**
 * Whether a download is Valence's to clear up once it is done, as the indexer it came from is set
 * now, so changing an indexer changes what becomes of what it already sent. A download that does
 * not say which indexer it came from is matched by name, where only one indexer has that name, and
 * one whose indexer cannot be found keeps what was decided when it was sent.
 *
 * @param record - The download.
 * @param indexers - The indexers there are.
 * @returns Whether to clear it up.
 */
const removesNow = (
  record: Pick<SentDownloadRecord, "indexerId" | "indexerName" | "removesWhenDone">,
  indexers: readonly SeedingIndexer[],
): boolean => {
  const { indexerId = null } = record;
  const [indexer, another] =
    indexerId === null
      ? indexers.filter((one) => one.name === record.indexerName)
      : indexers.filter((one) => one.id === indexerId);

  return indexer === undefined || another !== undefined
    ? record.removesWhenDone
    : (indexer.removesWhenDone ?? removesByDefault(indexer));
};

/**
 * The queue of everything Valence has handed to a download client: sending a release to the right
 * client, under the client's category for the kind of library it is for, following each download as
 * its client reports it, and pausing, resuming or removing it.
 *
 * Download clients cannot say when something changes, so each is asked in turn — every couple of
 * seconds while somebody is watching, and every half a minute otherwise, which is only to notice a
 * download finishing or failing. Whatever is listening hears the whole queue after every round, and
 * any events it has not yet acknowledged with it.
 *
 * What changes by the second — speed, time left, peers — is held in memory, and what matters after
 * a restart is kept: the state, why it failed, and progress once it has moved on by a percent.
 *
 * A download that disappears from its client before it finished counts as failed, since whatever
 * took it out, it will not finish now — once it has had a minute to appear, since a client can take
 * a moment to list something it has just been given.
 *
 * A torrent from an indexer Valence is allowed to clear up, as the indexer is set now, is removed,
 * with its files, once it has been filed into the library, or nothing needs it any more, and it has
 * given back whatever its tracker asked for. See
 * [`seedingRuleFor`] for whose rule wins, and [`hasSeededEnough`] for when it is met. A download
 * from a plugin's client seeds nothing here, so it is cleared away, at the service and its copy
 * here, as soon as it has been filed or nothing needs it.
 *
 * @param clients - The download clients, and how to speak to each.
 * @param downloads - Where what was sent is kept.
 * @param events - Where events wait for the server.
 * @param indexers - The indexers, for what each asks a torrent to give back.
 * @param fetchRelease - How to fetch a release from the indexer that found it.
 * @param judgeFiles - Asked whether the videos or the music's tracks a torrent turns out to hold are
 *   what was asked for, once its client can list them: a reason throws it out as a failure, as a
 *   program in it does, any files it names are left out of the download, and a question it could
 *   not answer leaves the files to be looked at again on the next pass.
 * @param refusesUnknownFiles - Whether a torrent holding nothing Valence can file is thrown out,
 *   for a client that does not say for itself.
 * @param now - The clock.
 * @param schedule - How to wait before asking again.
 * @param watchedEveryMs - How often to ask while somebody watches.
 * @param idleEveryMs - How often to ask otherwise.
 * @param board - Which finished downloads are being imported, or are lined up to be.
 * @returns The queue.
 */
const createDownloadQueue = ({
  clients,
  downloads,
  events,
  indexers = { records: () => Promise.resolve([]) },
  fetchRelease,
  judgeFiles,
  refusesUnknownFiles = () => Promise.resolve(true),
  now = () => new Date(),
  schedule = waitThenRun,
  watchedEveryMs = WATCHED_EVERY_MS,
  idleEveryMs = IDLE_EVERY_MS,
  board = { stateOf: () => null, progressOf: () => null },
}: CreateDownloadQueueOptions) => {
  const live = new Map<string, Live>();
  const readings = new Map<string, ClientReading>();
  const listeners = new Set<(frame: DownloadStreamFrame) => void>();
  let checkedAt: string | null = null;
  let checking: Promise<void> | null = null;
  let isWatched = false;
  let isRunning = false;
  let cancel: (() => void) | null = null;

  const shown = (
    record: SentDownloadRecord,
    named: ReadonlyMap<string, DownloadClientRecord>,
  ): QueuedDownload => {
    const current = live.get(record.id) ?? {
      ...NOTHING_LIVE,
      progress: record.progress,
      doneBytes: record.doneBytes,
    };

    return {
      id: record.id,
      clientId: record.clientId,
      clientName:
        named.get(record.clientId)?.name ??
        t("requests.downloads.downloadQueue.aClientThatHasGone"),
      protocol: record.protocol,
      libraryKind: record.libraryKind,
      title: record.title,
      indexerName: record.indexerName,
      state: record.state,
      canPause: !["plugin", "direct"].includes(named.get(record.clientId)?.kind ?? ""),
      wasPaused: record.wasPaused,
      problem: record.problem,
      problemCode: record.problemCode,
      ...current,
      phase: current.phase ?? null,
      sharerQueue: current.sharerQueue ?? null,
      sizeBytes: record.sizeBytes,
      sentAt: record.sentAt,
      finishedAt: record.finishedAt,
      filedInto: record.filedInto,
      filingProblem: record.filingProblem,
      filingProblemCode: record.filingProblemCode,
      isForRequest:
        (record.requestId ?? null) !== null &&
        record.libraryId === null &&
        record.isUnneeded !== true,
      filing: board.stateOf(record.id),
      filingProgress: board.progressOf(record.id),
    };
  };

  const queue = async (): Promise<DownloadQueue> => {
    const [kept, sent] = await Promise.all([clients.records(), downloads.list()]);
    const named = new Map(kept.map((client) => [client.id, client]));

    return {
      clients: kept
        .toSorted(
          (left, right) => left.priority - right.priority || left.name.localeCompare(right.name),
        )
        .map((client) => {
          const reading = readings.get(client.id);

          return {
            id: client.id,
            name: client.name,
            kind: client.kind,
            isEnabled: client.isEnabled,
            isReachable: reading?.isReachable ?? false,
            problem: reading?.problem ?? null,
            problemCode: reading?.problemCode ?? null,
            downloadBytesPerSecond: reading?.downloadBytesPerSecond ?? null,
            uploadBytesPerSecond: reading?.uploadBytesPerSecond ?? null,
            checkedAt: reading?.checkedAt ?? null,
          };
        }),
      downloads: sent
        .toSorted((left, right) => right.sentAt.localeCompare(left.sentAt))
        .map((record) => shown(record, named)),
      checkedAt,
    };
  };

  const announce = async (): Promise<void> => {
    if (listeners.size === 0) {
      return;
    }

    const frame: DownloadStreamFrame = { kind: "queue", queue: await queue() };
    const pending = await events.pending();

    for (const listener of listeners) {
      listener(frame);

      if (pending.length > 0) {
        listener({ kind: "events", events: pending });
      }
    }
  };

  const follow = async (
    record: SentDownloadRecord,
    item: ClientItem | null,
    clientName: string,
  ): Promise<void> => {
    const at = now().toISOString();

    if (item === null) {
      live.delete(record.id);

      const isJustSent = now().getTime() - Date.parse(record.sentAt) < MISSING_AFTER_MS;

      if (record.state === "done" || record.state === "failed" || isJustSent) {
        return;
      }

      await downloads.remove(record.id);
      await events.add({
        kind: "failed",
        title: record.title,
        clientName,
        problem: toMessage("requests.downloads.downloadQueue.itIsNoLongerInClientName", {
          clientName,
        }),
      });

      return;
    }

    live.set(record.id, {
      phase: item.phase ?? null,
      sharerQueue: item.sharerQueue ?? null,
      progress: item.progress,
      doneBytes: item.doneBytes,
      downloadBytesPerSecond: item.downloadBytesPerSecond,
      uploadBytesPerSecond: item.uploadBytesPerSecond,
      secondsLeft: item.secondsLeft,
      seeds: item.seeds,
      peers: item.peers,
    });

    const next = {
      state: item.state,
      problem: item.problem,
      progress: item.progress,
      doneBytes: item.doneBytes,
      sizeBytes: item.sizeBytes ?? record.sizeBytes,
      contentPath: item.path ?? record.contentPath,
    };
    const hasStarted = record.startedAt === null && (item.doneBytes ?? 0) > 0;
    const hasMoved =
      hasStarted ||
      Math.abs(next.progress - record.progress) >= PROGRESS_WORTH_KEEPING ||
      next.sizeBytes !== record.sizeBytes ||
      next.contentPath !== record.contentPath;

    if (
      next.state === record.state &&
      next.problem?.message === record.problem?.message &&
      !hasMoved
    ) {
      return;
    }

    await downloads.update(record.id, {
      ...next,
      ...(next.state === "paused" ? { wasPaused: true } : {}),
      problemCode: null,
      ...(next.state === "done" && record.finishedAt === null ? { finishedAt: at } : {}),
      ...(hasStarted ? { startedAt: at } : {}),
      updatedAt: at,
    });

    if (next.state === "failed" && record.state !== "failed") {
      await events.add({
        kind: "failed",
        title: record.title,
        clientName,
        problem:
          next.problem ??
          toMessage("requests.downloads.downloadQueue.clientNameSaysItFailed", { clientName }),
      });
    }
  };

  const checkFiles = async (
    record: SentDownloadRecord,
    item: ClientItem | null,
    adapter: DownloadClientAdapter,
    client: Pick<DownloadClientRecord, "name" | "giveUpRules">,
  ): Promise<void> => {
    const clientName = client.name;

    if (
      record.protocol !== "torrent" ||
      record.filesChecked ||
      item === null ||
      !FILES_CHECKED_WHILE.has(item.state) ||
      adapter.files === undefined
    ) {
      return;
    }

    const files = await adapter.files(record.remoteId).catch(() => null);

    if (files === null) {
      return;
    }

    const sorted = sortTorrentFiles(files, record.libraryKind);
    const at = now().toISOString();

    if (
      sorted.program === null &&
      !sorted.hasWanted &&
      !(client.giveUpRules.refusesUnknownFiles ?? (await refusesUnknownFiles()))
    ) {
      await downloads.update(record.id, { filesChecked: true, updatedAt: at });

      return;
    }
    const judged =
      sorted.program !== null ||
      !sorted.hasWanted ||
      (sorted.videos.length === 0 && sorted.tracks.length === 0)
        ? { isAnswered: true, ...NOTHING_JUDGED }
        : await (
            judgeFiles?.(record, sorted.videos, sorted.tracks) ?? Promise.resolve(NOTHING_JUDGED)
          ).then(
            (said) => ({ isAnswered: true, ...said }),
            () => ({ isAnswered: false, ...NOTHING_JUDGED }),
          );

    if (!judged.isAnswered) {
      return;
    }

    const problem =
      sorted.program !== null
        ? toMessage("requests.downloads.downloadQueue.itHoldsAProgramProgramWhich", {
            program: sorted.program,
          })
        : sorted.hasWanted
          ? judged.refusal
          : toMessage("requests.downloads.downloadQueue.itHoldsNothingValenceCanFile");

    if (problem === null) {
      const skipping = new Set(judged.skipping);
      const letting = new Set(judged.letting ?? []);

      await adapter.want?.(
        record.remoteId,
        files.flatMap((file) => (letting.has(file.name) ? [file.index] : [])),
      );
      await adapter.skip?.(record.remoteId, [
        ...sorted.unwanted,
        ...files.flatMap((file) => (skipping.has(file.name) ? [file.index] : [])),
      ]);
      await downloads.update(record.id, { filesChecked: true, updatedAt: at });

      return;
    }

    await adapter.remove(record.remoteId, true);
    live.delete(record.id);
    await downloads.update(record.id, {
      state: "failed",
      problem,
      filesChecked: true,
      updatedAt: at,
    });
    await events.add({ kind: "failed", title: record.title, clientName, problem });
  };

  const clearUp = async (
    record: SentDownloadRecord,
    item: ClientItem | null,
    adapter: DownloadClientAdapter,
    client: Pick<DownloadClientRecord, "name" | "kind">,
    seeders: () => Promise<SeedingIndexer[]>,
  ): Promise<boolean> => {
    const clientName = client.name;

    if (
      item === null ||
      item.state !== "done" ||
      (record.filedInto === null && record.isUnneeded !== true)
    ) {
      return false;
    }

    const isCopy = client.kind === "plugin" || client.kind === "direct";

    if (
      !isCopy &&
      (record.wasPaused ||
        !hasSeededEnough({ ...item, sizeBytes: item.sizeBytes ?? record.sizeBytes }, record) ||
        !removesNow(record, await seeders()))
    ) {
      return false;
    }

    const current = record.filedInto === null ? await downloads.find(record.id) : record;

    if (current === null || (current.filedInto === null && current.isUnneeded !== true)) {
      return false;
    }

    try {
      await adapter.remove(record.remoteId, true);
    } catch {
      return false;
    }

    live.delete(record.id);

    await downloads.remove(record.id);
    await events.add({
      kind: "sweptUp",
      title: record.title,
      clientName,
    });

    return true;
  };

  const round = async (): Promise<void> => {
    const [kept, sent] = await Promise.all([clients.records(), downloads.list()]);
    let listed: Promise<SeedingIndexer[]> | null = null;
    const seeders = () => (listed ??= indexers.records().catch(() => []));

    await Promise.all(
      kept
        .filter(
          (client) => client.isEnabled || sent.some((record) => record.clientId === client.id),
        )
        .map(async (client) => {
          const at = now().toISOString();
          const adapter = clients.adapterOf(client);

          try {
            const [items, speeds] = await Promise.all([adapter.list(), adapter.speeds()]);
            const byId = new Map(items.map((item) => [item.remoteId.toLowerCase(), item]));

            readings.set(client.id, {
              isReachable: true,
              problem: null,
              problemCode: null,
              ...speeds,
              checkedAt: at,
            });

            for (const record of sent.filter((one) => one.clientId === client.id)) {
              const item = byId.get(record.remoteId.toLowerCase()) ?? null;

              if (await clearUp(record, item, adapter, client, seeders)) {
                continue;
              }

              await follow(record, item, client.name);
              await checkFiles(record, item, adapter, client);
            }
          } catch (error) {
            readings.set(client.id, {
              isReachable: false,
              problem: error instanceof DownloadClientFailure ? error.translatable : UNASKABLE,
              problemCode: error instanceof DownloadClientFailure ? error.problemCode : null,
              downloadBytesPerSecond: null,
              uploadBytesPerSecond: null,
              checkedAt: at,
            });
          }
        }),
    );

    checkedAt = now().toISOString();

    await announce();
  };

  const check = (): Promise<void> => {
    checking ??= round().finally(() => {
      checking = null;
    });

    return checking;
  };

  const reschedule = (): void => {
    cancel?.();
    cancel = isRunning
      ? schedule(
          () => {
            void check().finally(reschedule);
          },
          isWatched ? watchedEveryMs : idleEveryMs,
        )
      : null;
  };

  const find = async (id: string) => {
    const record = await downloads.find(id);
    const client =
      record === null
        ? undefined
        : (await clients.records()).find((one) => one.id === record.clientId);

    return record === null || client === undefined ? null : { record, client };
  };

  const act = async (
    id: string,
    what: (found: { record: SentDownloadRecord; client: DownloadClientRecord }) => Promise<void>,
  ): Promise<QueuedDownload | { refused: Message } | null> => {
    const found = await find(id);

    if (found === null) {
      return null;
    }

    try {
      await what(found);
    } catch (error) {
      return { refused: error instanceof DownloadClientFailure ? error.translatable : UNASKABLE };
    }

    await check();

    const record = await downloads.find(id);

    return record === null ? null : shown(record, new Map([[found.client.id, found.client]]));
  };

  return {
    queue,

    check,

    send: async (release: ReleaseSend): Promise<QueuedDownload | NotSent> => {
      const read = ReleaseSendSchema.parse(release);
      const kept = await clients.records();
      const wanted = read.protocol === "soulseek" ? read.indexerId : read.clientId;
      const client =
        wanted === undefined
          ? kept
              .filter((one) => one.isEnabled && protocolOfClient(one) === read.protocol)
              .toSorted((left, right) => left.priority - right.priority)[0]
          : kept.find((one) => one.id === wanted && one.isEnabled);

      if (client === undefined) {
        return {
          refused:
            wanted === undefined
              ? toMessage(
                  read.protocol === "torrent"
                    ? "requests.downloads.noTorrentClient"
                    : "requests.downloads.noUsenetClient",
                )
              : toMessage("requests.downloads.downloadQueue.thatDownloadClientIsNotSet"),
          problemCode: null,
          isTheRelease: false,
        };
      }

      if (protocolOfClient(client) !== read.protocol) {
        return {
          refused: toMessage("requests.downloads.downloadQueue.nameCannotTakeAProtocolRelease", {
            name: client.name,
            protocol: read.protocol,
          }),
          problemCode: null,
          isTheRelease: false,
        };
      }

      let file: ReleaseFile | null;

      if (read.url.startsWith("magnet:") && !isSingleMagnetLink(read.url)) {
        return {
          refused: toMessage("requests.downloads.qbittorrentAdapter.theReleaseIsNotATorrent"),
          problemCode: null,
          isTheRelease: true,
        };
      }

      try {
        file = read.url.startsWith("magnet:")
          ? { kind: "magnet", url: read.url }
          : await fetchRelease(read.indexerId, read.url);
      } catch (error) {
        return error instanceof IndexerFailure
          ? { refused: error.translatable, problemCode: error.problemCode, isTheRelease: true }
          : {
              refused: toMessage("requests.app.theReleaseCouldNotBeFetched"),
              problemCode: null,
              isTheRelease: true,
            };
      }

      if (file === null) {
        return {
          refused: toMessage("requests.downloads.downloadQueue.theIndexerThatFoundItIs"),
          problemCode: null,
          isTheRelease: true,
        };
      }

      let remoteId: string;

      try {
        remoteId = await clients
          .adapterOf(client)
          .add(file, read.title, client.categories[categoryKindOf(read.libraryKind)]);
      } catch (error) {
        return error instanceof DownloadClientFailure
          ? {
              refused: error.translatable,
              problemCode: error.problemCode,
              isTheRelease: error.isTheRelease,
            }
          : { refused: UNASKABLE, problemCode: null, isTheRelease: false };
      }

      const at = now().toISOString();
      const found = (await downloads.list()).find(
        (record) => record.clientId === client.id && record.remoteId === remoteId,
      );
      const already =
        found?.protocol === "torrent" && found.filesChecked
          ? ((await downloads.update(found.id, { filesChecked: false, updatedAt: at })) ?? found)
          : found;
      const refiled =
        already === undefined || read.library === null || already.filedInto !== null
          ? already
          : ((await downloads.update(already.id, {
              libraryId: read.library.id,
              libraryPath: read.library.path,
              filingProblem: null,
              filingProblemCode: null,
              filingAttempts: 0,
              updatedAt: at,
            })) ?? already);
      const record =
        refiled ??
        (await downloads.insert({
          id: randomUUID(),
          clientId: client.id,
          remoteId,
          contentPath: null,
          libraryId: read.library?.id ?? null,
          libraryPath: read.library?.path ?? null,
          filedInto: null,
          filingProblem: null,
          filingProblemCode: null,
          filingAttempts: 0,
          filesChecked: false,
          wasPaused: false,
          indexerId: read.indexerId,
          ...seedingRuleFor(
            (await indexers.records()).find((one) => one.id === read.indexerId) ?? null,
            read,
          ),
          protocol: read.protocol,
          libraryKind: read.libraryKind,
          title: read.title,
          indexerName: read.indexerName,
          state: "queued",
          problem: null,
          problemCode: null,
          progress: 0,
          sizeBytes: read.sizeBytes,
          doneBytes: null,
          sentAt: at,
          finishedAt: null,
          startedAt: null,
          updatedAt: at,
        }));

      if (already === undefined) {
        await events.add({
          kind: "started",
          title: read.title,
          clientName: client.name,
        });
      }

      void check();

      return shown(record, new Map([[client.id, client]]));
    },

    pause: (id: string) =>
      act(id, ({ record, client }) => clients.adapterOf(client).pause(record.remoteId)),

    resume: (id: string) =>
      act(id, ({ record, client }) => clients.adapterOf(client).resume(record.remoteId)),

    remove: async (id: string, deleteData: boolean): Promise<boolean | { refused: Message }> => {
      const found = await find(id);

      if (found === null) {
        return false;
      }

      try {
        await clients.adapterOf(found.client).remove(found.record.remoteId, deleteData);
      } catch (error) {
        return { refused: error instanceof DownloadClientFailure ? error.translatable : UNASKABLE };
      }

      live.delete(id);
      await downloads.remove(id);
      await announce();

      return true;
    },

    layoutOf: async (id: string): Promise<TorrentLayout | null> => {
      const found = await find(id);
      const adapter = found === null ? null : clients.adapterOf(found.client);

      if (found === null || adapter?.layout === undefined) {
        return null;
      }

      return adapter.layout(found.record.remoteId).catch(() => null);
    },

    recheck: async (id: string): Promise<boolean> => {
      const found = await find(id);
      const adapter = found === null ? null : clients.adapterOf(found.client);

      if (found === null || adapter?.recheck === undefined) {
        return false;
      }

      try {
        await adapter.recheck(found.record.remoteId);
        await adapter.resume(found.record.remoteId);
      } catch {
        return false;
      }

      await downloads.update(found.record.id, {
        state: "processing",
        updatedAt: now().toISOString(),
      });

      return true;
    },

    watch: (watching: boolean): void => {
      const isNewlyWatched = watching && !isWatched;

      isWatched = watching;
      reschedule();

      if (isNewlyWatched) {
        void check();
      }
    },

    listen: (listener: (frame: DownloadStreamFrame) => void): (() => void) => {
      listeners.add(listener);

      void (async () => {
        listener({ kind: "queue", queue: await queue() });

        const pending = await events.pending();

        if (pending.length > 0) {
          listener({ kind: "events", events: pending });
        }
      })();

      return () => {
        listeners.delete(listener);

        if (listeners.size === 0 && isWatched) {
          isWatched = false;
          reschedule();
        }
      };
    },

    acknowledge: (ids: readonly number[]): Promise<void> => events.acknowledge(ids),

    start: (): void => {
      isRunning = true;
      reschedule();
      void check();
    },

    stop: (): void => {
      isRunning = false;
      reschedule();
    },
  };
};

type DownloadQueueService = ReturnType<typeof createDownloadQueue>;

export type { DownloadQueueService };

export { createDownloadQueue };
