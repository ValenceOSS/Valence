import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import { t } from "@ValenceI18n/t";
import { randomUUID } from "node:crypto";
import { rm, stat } from "node:fs/promises";
import { basename, dirname } from "node:path";
import { and, asc, count, eq, inArray, isNotNull, ne, notInArray, or } from "drizzle-orm";
import { countAffected } from "@ValenceDatabase/countAffected";
import { estimateReencodeBytes } from "@ValenceCore/functions/estimateReencodeBytes";
import { planReencodeSpec } from "@ValenceCore/functions/planReencodeSpec";
import { renditionLabel } from "@ValenceCore/functions/renditionLabel";
import { MonitorDisksSchema } from "@ValenceServer/maintenance/DiskUse";
import { mediaItem, mediaRendition, reencodeRequest } from "@ValenceServer/db/Schema";
import { RenditionSchema } from "@ValenceContracts/schemas/Rendition";
import {
  REENCODES_STILL_TO_BE_WRITTEN,
  REENCODES_UNDER_WAY,
  ReencodeSchema,
  ReencodeSettingsSchema,
} from "@ValenceContracts/schemas/Reencode";
import { MediaFactsSchema } from "@ValenceServer/reencode/MediaFacts";
import { canWriteInto } from "@ValenceServer/reencode/canWriteInto";
import { factsFromProbe } from "@ValenceServer/reencode/factsFromProbe";
import { freeBytesOn } from "@ValenceServer/reencode/freeBytesOn";
import { keptCopyPathFor } from "@ValenceServer/reencode/keptCopyPathFor";
import { reencodePathsFor } from "@ValenceServer/reencode/reencodePathsFor";
import { refuseReencode } from "@ValenceServer/reencode/refuseReencode";
import { restoreOriginal } from "@ValenceServer/reencode/restoreOriginal";
import { swapIntoPlace } from "@ValenceServer/reencode/swapIntoPlace";
import type { MediaFacts } from "@ValenceServer/reencode/MediaFacts";
import type { ReencodeService } from "@ValenceServer/reencode/ReencodeService";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { MediaItem } from "@ValenceContracts/schemas/MediaItem";
import type {
  Reencode,
  ReencodeCandidate,
  ReencodeOrigin,
  ReencodeSettings,
} from "@ValenceContracts/schemas/Reencode";
import type { Rendition } from "@ValenceContracts/schemas/Rendition";
import type {
  Transcoder,
  TranscoderCapabilities,
} from "@ValenceServer/transcoder/TranscoderClient";
import { describeFailure } from "@ValenceServer/logging/describeFailure";

const SAMPLE_SECONDS = 60;

const A_SCENE_WITH_MOTION = 0.4;

const ASK_AGAIN_MS = 4000;

type ReencodeSubject = {
  item: MediaItem;
  title: string;
  seriesTitle: string | null;
  path: string;
  libraryId: string;
  libraryPath: string;
  isSplit?: boolean;
};

type ReencodeMedia = {
  findForReencode: (mediaId: string) => Promise<ReencodeSubject | null>;
};

type CreateDatabaseReencodeServiceOptions = {
  db: AnyValenceDatabase;
  media: ReencodeMedia;
  transcoder: Transcoder;
  capabilities: () => Promise<TranscoderCapabilities>;
  forcedAccel: () => Promise<string>;
  isBeingWatched: (mediaId: string) => boolean;
  awaitingReviewCap: () => Promise<number>;
  afterChange: (mediaItemId: string) => Promise<void>;
  onProblem?: (what: string, reason: Message) => void;
  wait?: (milliseconds: number) => Promise<void>;
};

type RequestRow = typeof reencodeRequest.$inferSelect;

type EncodeOutcome = "done" | "deferred";

type WhereItGoes = {
  directory: string;
  output: string;
};

/**
 * Whether a file is there at all, asked of the filesystem.
 *
 * @param path - The file.
 * @returns Whether anything is at that path.
 */
const isThere = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false,
  );

/**
 * Where a request's encode is written and which folder that needs to be able to write to: for a
 * copy kept alongside, wherever its placement says, and for a replacement, the library's own
 * Valence folder.
 *
 * @param subject - The film and its library.
 * @param settings - What was asked for.
 * @param requestId - The request.
 * @returns The folder, and the file.
 */
const whereItGoes = (
  subject: ReencodeSubject,
  settings: ReencodeSettings,
  requestId: string,
): WhereItGoes => {
  if (settings.mode === "keep") {
    return keptCopyPathFor({
      libraryPath: subject.libraryPath,
      originalPath: subject.path,
      requestId,
      item: subject.item,
      settings,
      ...(subject.isSplit === undefined ? {} : { isSplit: subject.isSplit }),
    });
  }

  const { directory, output } = reencodePathsFor(subject.libraryPath, subject.path, requestId);

  return { directory, output };
};

/**
 * What a request may carry beyond the four choices every request makes, which only a copy kept
 * alongside uses: a replacement keeps its path, so its container and place are the original's.
 *
 * @param settings - What was asked for.
 * @returns The settings, with what does not apply left out.
 */
const applicableTo = (settings: ReencodeSettings): ReencodeSettings => {
  const { mode, quality, videoCodec, audio } = settings;
  const ceiling =
    settings.maxBitrateKbps === undefined ? {} : { maxBitrateKbps: settings.maxBitrateKbps };

  if (mode !== "keep") {
    return { mode, quality, videoCodec, audio, ...ceiling };
  }

  return {
    mode,
    quality,
    videoCodec,
    audio,
    ...ceiling,
    ...(settings.container === undefined ? {} : { container: settings.container }),
    ...(settings.placement === undefined ? {} : { placement: settings.placement }),
  };
};

/**
 * Waits, so a poll of the media service is a poll rather than a spin.
 *
 * @param milliseconds - How long to wait.
 * @returns Nothing, once that long has passed.
 */
const sleep = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

/**
 * What a stored request was asked for, read back out of its row.
 *
 * Through the schema rather than by trusting the columns. The check constraints make the values
 * legal, not typed, and everything downstream reasons about a mode and a rung rather than about
 * two strings.
 *
 * @param row - The stored request.
 * @returns What was chosen.
 */
const settingsOf = (row: RequestRow): ReencodeSettings =>
  ReencodeSettingsSchema.parse({
    mode: row.mode,
    quality: row.quality,
    videoCodec: row.videoCodec,
    audio: row.audio,
    ...(row.container === null ? {} : { container: row.container }),
    ...(row.maxBitrateKbps === null ? {} : { maxBitrateKbps: row.maxBitrateKbps }),
    ...(row.mode === "keep" ? { placement: row.placement } : {}),
  });

/**
 * A stored request as the administrator's screen reads it.
 *
 * @param row - The row.
 * @param title - What the item is called, and what programme it belongs to.
 * @returns The request.
 */
const asReencode = (
  row: RequestRow,
  title: { title: string; seriesTitle: string | null; durationSeconds: number },
): Reencode =>
  ReencodeSchema.parse({
    id: row.id,
    mediaId: row.mediaItemId,
    libraryId: row.libraryId,
    title: title.title,
    seriesTitle: title.seriesTitle,
    ...settingsOf(row),
    state: row.state,
    origin: row.origin,
    durationSeconds: title.durationSeconds,
    originalSizeBytes: row.originalSizeBytes,
    estimatedBytes: row.estimatedBytes,
    producedBytes: row.producedBytes,
    progress: row.progress / 100,
    bytesPerSecond: row.bytesPerSecond,
    failure: row.failure,
    hasSample: row.samplePath !== null,
    askedAt: row.askedAt.toISOString(),
    startedAt: row.startedAt?.toISOString() ?? null,
    encodedAt: row.encodedAt?.toISOString() ?? null,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
  });

/**
 * Re-encoding as it actually runs: weighing what a batch would cost, queueing it, producing each
 * file one at a time, and holding every replacement until a person has judged it.
 *
 * Sequential on purpose. At its peak a replacement holds the original, the new file and whatever
 * ffmpeg is still writing, so processing a batch in parallel multiplies the worst case by the size
 * of the batch — and a feature for reclaiming storage must not be the thing that exhausts it.
 *
 * @param options - The database, the library to read files from, the media service to run encodes
 *   on, and the facts only the rest of the server knows: what is being watched, how many encodes may
 *   wait for judgement at once, and what to do once an item's bytes have changed underneath it.
 * @returns The service.
 */
const createDatabaseReencodeService = ({
  db,
  media,
  transcoder,
  capabilities,
  forcedAccel,
  isBeingWatched,
  awaitingReviewCap,
  afterChange,
  onProblem,
  wait = sleep,
}: CreateDatabaseReencodeServiceOptions): ReencodeService => {
  const freeBytesFor = async (path: string): Promise<number | null> => {
    const report = MonitorDisksSchema.safeParse(await transcoder.readMonitor());

    return report.success ? freeBytesOn(report.data.resources.disks, path) : null;
  };

  const committedBytes = async (): Promise<number> => {
    const rows = await db
      .select({ estimatedBytes: reencodeRequest.estimatedBytes })
      .from(reencodeRequest)
      .where(inArray(reencodeRequest.state, [...REENCODES_STILL_TO_BE_WRITTEN]));

    return rows.reduce((total, row) => total + (row.estimatedBytes ?? 0), 0);
  };

  const awaitingReviewCount = async (): Promise<number> => {
    const rows = await db
      .select({ counted: count() })
      .from(reencodeRequest)
      .where(eq(reencodeRequest.state, "awaitingReview"));

    return rows[0]?.counted ?? 0;
  };

  const underWayFor = async (mediaIds: string[]): Promise<Set<string>> => {
    if (mediaIds.length === 0) {
      return new Set();
    }

    const rows = await db
      .select({ mediaItemId: reencodeRequest.mediaItemId })
      .from(reencodeRequest)
      .where(
        and(
          inArray(reencodeRequest.mediaItemId, mediaIds),
          inArray(reencodeRequest.state, [...REENCODES_UNDER_WAY]),
        ),
      );

    return new Set(rows.map((row) => row.mediaItemId));
  };

  const isKeptAt = async (path: string): Promise<boolean> => {
    const rows = await db
      .select({ id: mediaRendition.id })
      .from(mediaRendition)
      .where(eq(mediaRendition.path, path))
      .limit(1);

    return rows.length > 0;
  };

  const weigh = async (
    mediaIds: string[],
    settings: ReencodeSettings,
  ): Promise<{ candidates: ReencodeCandidate[]; subjects: Map<string, ReencodeSubject> }> => {
    const underWay = await underWayFor(mediaIds);
    const subjects = new Map<string, ReencodeSubject>();
    const candidates: ReencodeCandidate[] = [];
    const writable = new Map<string, boolean>();

    for (const mediaId of mediaIds) {
      const found = await media.findForReencode(mediaId);

      if (found === null) {
        continue;
      }

      subjects.set(mediaId, found);

      const { directory, output } = whereItGoes(found, settings, "probe");
      const known = writable.get(directory) ?? (await canWriteInto(directory));

      writable.set(directory, known);

      const isBeside = settings.mode === "keep" && settings.placement === "beside";
      const isOccupied = isBeside && (await isThere(output));
      const isKnown = isOccupied && (await isKeptAt(output));

      candidates.push({
        mediaId,
        title: found.title,
        seriesTitle: found.seriesTitle,
        libraryId: found.libraryId,
        sizeBytes: found.item.sizeBytes ?? 0,
        durationSeconds: found.item.durationSeconds,
        width: found.item.width,
        height: found.item.height,
        videoCodec: found.item.videoCodec,
        videoRange: found.item.videoRange,
        estimatedBytes: estimateReencodeBytes(found.item, settings),
        refusal: refuseReencode({
          item: found.item,
          settings,
          isAlreadyUnderWay: underWay.has(mediaId),
          isBeingWatched: isBeingWatched(mediaId),
          isFolderWritable: known,
          isAlreadyKept: isKnown,
          takenName: isOccupied && !isKnown ? basename(output) : null,
          ...(found.isSplit === undefined ? {} : { isSplit: found.isSplit }),
        }),
      });
    }

    return { candidates, subjects };
  };

  const titleFor = async (
    row: RequestRow,
  ): Promise<{ title: string; seriesTitle: string | null; durationSeconds: number }> => {
    const found = await media.findForReencode(row.mediaItemId);

    return {
      title: found?.title ?? t("server.reencode.databaseReencodeService.aFileThatIsNoLonger"),
      seriesTitle: found?.seriesTitle ?? null,
      durationSeconds: found?.item.durationSeconds ?? 1,
    };
  };

  const writeFacts = async (mediaItemId: string, facts: MediaFacts): Promise<void> => {
    await db
      .update(mediaItem)
      .set({
        sizeBytes: facts.sizeBytes,
        modifiedAtMs: facts.modifiedAtMs,
        container: facts.container,
        durationSeconds: facts.durationSeconds,
        bitrateKbps: facts.bitrateKbps,
        videoCodec: facts.videoCodec,
        videoRange: facts.videoRange,
        videoRangeBase: facts.videoRangeBase,
        videoBitDepth: facts.videoBitDepth,
        canCopySegments: facts.canCopySegments,
        videoLevel: facts.videoLevel,
        videoFrameRate: facts.videoFrameRate,
        videoIsInterlaced: facts.videoIsInterlaced,
        videoRefFrames: facts.videoRefFrames,
        videoCodecTag: facts.videoCodecTag,
        videoPixelAspect: facts.videoPixelAspect,
        videoRotationDegrees: facts.videoRotationDegrees,
        width: facts.width,
        height: facts.height,
        audioStreams: facts.audioStreams,
        subtitleStreams: facts.subtitleStreams,
        chapters: facts.chapters,
        updatedAt: new Date(),
      })
      .where(eq(mediaItem.id, mediaItemId));
  };

  const readFacts = async (path: string): Promise<MediaFacts> => {
    const [probe, found] = await Promise.all([transcoder.probe(path), stat(path)]);

    return factsFromProbe({
      probe,
      sizeBytes: found.size,
      modifiedAtMs: Math.floor(found.mtimeMs),
    });
  };

  /**
   * Takes a replacement waiting for review into the state it is being decided into, but only where
   * it is still waiting, so a second confirm or reject, or one of each at once, finds it already
   * taken and does nothing to the files.
   *
   * @param id - The request.
   * @param decided - Where the review is going.
   * @returns The request as it was while waiting, or null where it was not waiting.
   */
  const claimReview = async (
    id: string,
    decided: "finished" | "rejected",
  ): Promise<RequestRow | null> => {
    const [row] = await db.select().from(reencodeRequest).where(eq(reencodeRequest.id, id));

    if (row === undefined) {
      return null;
    }

    const claimed = await db
      .update(reencodeRequest)
      .set({ state: decided })
      .where(and(eq(reencodeRequest.id, id), eq(reencodeRequest.state, "awaitingReview")));

    return countAffected(claimed) === 1 ? row : null;
  };

  /**
   * Puts a review that could not be carried out, or was cut short, back to waiting, so it can be
   * asked again.
   *
   * @param id - The request.
   */
  const giveBackReview = async (id: string): Promise<void> => {
    await db
      .update(reencodeRequest)
      .set({ state: "awaitingReview" })
      .where(eq(reencodeRequest.id, id));
  };

  const failWith = async (id: string, reason: Message): Promise<void> => {
    onProblem?.("reencode", reason);

    await db
      .update(reencodeRequest)
      .set({ state: "failed", failure: reason, progress: 0, bytesPerSecond: null })
      .where(and(eq(reencodeRequest.id, id), ne(reencodeRequest.state, "cancelled")));
  };

  const isStillWanted = async (
    id: string,
    whileIt: "encoding" | "verifying" = "encoding",
  ): Promise<boolean> => {
    const rows = await db
      .select({ state: reencodeRequest.state })
      .from(reencodeRequest)
      .where(eq(reencodeRequest.id, id))
      .limit(1);

    return rows[0]?.state === whileIt;
  };

  /**
   * Takes the oldest thing waiting, in a way nothing else can take at the same time.
   *
   * Reading a row and then marking it is two steps, and two workers reading between each other's
   * steps both believe they have it — so one film is encoded twice, onto one path, by two processes
   * writing over each other. So the finding locks the row it found, skipping any another worker
   * holds, and the taking happens before the lock lets go: whoever gets there second finds nothing
   * rather than finding the same thing.
   *
   * One at a time and oldest first, deliberately. At its peak a replacement holds the original, the
   * new file and whatever ffmpeg is still writing, so running a batch in parallel multiplies the
   * worst case by the size of the batch — and a feature for reclaiming storage must not be the
   * thing that exhausts it. Whatever an administrator asked for goes before anything
   * pre-transcoding queued, since `admin` sorts before `preTranscode`.
   *
   * @param passedOver - Requests put back this run, which wait for the next.
   * @returns The request now being worked on, or nothing where none was waiting.
   */
  const claimTheNextOne = async (
    passedOver: readonly string[],
  ): Promise<RequestRow | undefined> => {
    return db.transaction(async (tx) => {
      const [next] = await tx
        .select({ id: reencodeRequest.id })
        .from(reencodeRequest)
        .where(
          and(
            eq(reencodeRequest.state, "queued"),
            passedOver.length === 0 ? undefined : notInArray(reencodeRequest.id, [...passedOver]),
          ),
        )
        .orderBy(asc(reencodeRequest.origin), asc(reencodeRequest.askedAt))
        .limit(1)
        .for("update", { skipLocked: true });

      if (next === undefined) {
        return undefined;
      }

      await tx
        .update(reencodeRequest)
        .set({ state: "encoding", startedAt: new Date(), failure: null })
        .where(eq(reencodeRequest.id, next.id));

      const [taken] = await tx
        .select()
        .from(reencodeRequest)
        .where(eq(reencodeRequest.id, next.id))
        .limit(1);

      return taken;
    });
  };

  let hasSettledReviews = false;

  /**
   * Takes back up anything that was being worked on when this server last stopped.
   *
   * A server restarts for ordinary reasons — an update, a crash, somebody pulling a plug — and an
   * encode outlives it: the media service is a separate process and carries on writing. What does
   * not outlive it is the loop that was watching, so without this a row sits at `encoding` for ever
   * while a finished file sits unused beside the film, and that file can never be asked for again
   * because something is already under way on it.
   *
   * Simply queued again, because asking for a rendition that already exists answers that it is
   * ready rather than encoding it a second time. So work that finished is picked straight back up
   * at the swap, and work that did not starts over — without either case being written out here as
   * a special one.
   */
  const pickUpWhereItWasLeft = async (): Promise<void> => {
    const stranded = await db.transaction(async (tx) => {
      const found = await tx
        .select({ id: reencodeRequest.id, originalPath: reencodeRequest.originalPath })
        .from(reencodeRequest)
        .where(inArray(reencodeRequest.state, ["encoding", "verifying"]))
        .for("update");

      if (found.length > 0) {
        await tx
          .update(reencodeRequest)
          .set({ state: "queued", progress: 0, bytesPerSecond: null })
          .where(
            inArray(
              reencodeRequest.id,
              found.map((row) => row.id),
            ),
          );
      }

      return found;
    });

    for (const row of stranded) {
      onProblem?.(
        "reencode",
        toMessage("server.reencode.databaseReencodeService.tookOriginalPathBackUpSinceThis", {
          originalPath: row.originalPath,
        }),
      );
    }

    if (hasSettledReviews) {
      return;
    }

    hasSettledReviews = true;

    const halfDecided = await db
      .select({ id: reencodeRequest.id, asidePath: reencodeRequest.asidePath })
      .from(reencodeRequest)
      .where(
        and(
          inArray(reencodeRequest.state, ["finished", "rejected"]),
          isNotNull(reencodeRequest.asidePath),
        ),
      );

    for (const row of halfDecided) {
      await (row.asidePath !== null && (await isThere(row.asidePath))
        ? giveBackReview(row.id)
        : db
            .update(reencodeRequest)
            .set({ asidePath: null, samplePath: null })
            .where(eq(reencodeRequest.id, row.id)));
    }
  };

  const encode = async (row: RequestRow, isCancelled: () => boolean): Promise<EncodeOutcome> => {
    const found = await media.findForReencode(row.mediaItemId);

    if (found === null) {
      await failWith(
        row.id,
        toMessage("server.reencode.databaseReencodeService.thatFileIsNoLongerIn"),
      );

      return "done";
    }

    if (row.mode !== "keep" && found.isSplit === true) {
      await failWith(
        row.id,
        toMessage("server.reencode.refuseReencode.thisFilmIsSplitAcrossSeveral"),
      );

      return "done";
    }

    const paths = reencodePathsFor(found.libraryPath, found.path, row.id);
    const output = row.mode === "keep" ? row.workingPath : paths.output;
    const directory = row.mode === "keep" ? dirname(output) : paths.directory;

    if (!(await canWriteInto(directory))) {
      await failWith(
        row.id,
        toMessage("server.reencode.databaseReencodeService.valenceCannotWriteToTheFolder"),
      );

      return "done";
    }

    if (isBeingWatched(row.mediaItemId)) {
      if (row.origin === "preTranscode") {
        await db
          .update(reencodeRequest)
          .set({ state: "queued", startedAt: null, progress: 0, bytesPerSecond: null })
          .where(eq(reencodeRequest.id, row.id));

        return "deferred";
      }

      await failWith(
        row.id,
        toMessage("server.reencode.databaseReencodeService.somebodyStartedWatchingItSoIt"),
      );

      return "done";
    }

    const planned = planReencodeSpec({
      item: found.item,
      settings: settingsOf(row),
      inputPath: found.path,
      capabilities: await capabilities(),
      forcedAccel: await forcedAccel(),
    });

    if (planned.kind === "unsupported") {
      await failWith(row.id, planned.reason);

      return "done";
    }

    let answer = await transcoder.requestRendition({
      ...planned.request,
      durationSeconds: found.item.durationSeconds,
      outputPath: output,
    });

    while (!answer.isReady && (answer.failure ?? null) === null) {
      if (isCancelled()) {
        await transcoder.stopRendition(output);
        await db
          .update(reencodeRequest)
          .set({ state: "queued", progress: 0, bytesPerSecond: null })
          .where(and(eq(reencodeRequest.id, row.id), eq(reencodeRequest.state, "encoding")));

        return "done";
      }

      if (!(await isStillWanted(row.id))) {
        await transcoder.stopRendition(output).catch(() => false);

        return "done";
      }

      await wait(ASK_AGAIN_MS);

      await db
        .update(reencodeRequest)
        .set({ progress: answer.progress, bytesPerSecond: answer.bytesPerSecond ?? null })
        .where(eq(reencodeRequest.id, row.id));

      answer = await transcoder.requestRendition({
        ...planned.request,
        durationSeconds: found.item.durationSeconds,
        outputPath: output,
      });
    }

    if ((answer.failure ?? null) !== null) {
      await failWith(
        row.id,
        answer.failure === null || answer.failure === undefined
          ? toMessage("server.reencode.databaseReencodeService.theEncodeFailed")
          : verbatimMessage(answer.failure),
      );

      return "done";
    }

    if (!(await isStillWanted(row.id))) {
      await transcoder.forgetRendition(output).catch(() => false);

      return "done";
    }

    await db
      .update(reencodeRequest)
      .set({ state: "verifying", progress: 100, bytesPerSecond: null })
      .where(eq(reencodeRequest.id, row.id));

    const facts = await readFacts(output);

    if (row.mode === "keep") {
      const renditionId = randomUUID();

      await db.insert(mediaRendition).values({
        id: renditionId,
        mediaItemId: row.mediaItemId,
        kind: "pinned",
        path: output,
        label: renditionLabel({
          width: facts.width,
          height: facts.height,
          videoCodec: facts.videoCodec,
        }),
        quality: row.quality,
        sizeBytes: facts.sizeBytes,
        container: facts.container,
        durationSeconds: facts.durationSeconds,
        bitrateKbps: facts.bitrateKbps ?? 1,
        videoCodec: facts.videoCodec,
        videoRange: facts.videoRange,
        videoRangeBase: facts.videoRangeBase,
        videoBitDepth: facts.videoBitDepth,
        canCopySegments: facts.canCopySegments,
        videoLevel: facts.videoLevel,
        videoFrameRate: facts.videoFrameRate,
        videoIsInterlaced: facts.videoIsInterlaced,
        videoRefFrames: facts.videoRefFrames,
        videoCodecTag: facts.videoCodecTag,
        videoPixelAspect: facts.videoPixelAspect,
        videoRotationDegrees: facts.videoRotationDegrees,
        width: facts.width,
        height: facts.height,
        audioStreams: facts.audioStreams,
        subtitleStreams: facts.subtitleStreams,
        createdBy: row.askedBy,
      });

      await db
        .update(reencodeRequest)
        .set({
          state: "finished",
          renditionId,
          producedBytes: facts.sizeBytes,
          encodedAt: new Date(),
          reviewedAt: new Date(),
        })
        .where(eq(reencodeRequest.id, row.id));

      await afterChange(row.mediaItemId);

      return "done";
    }

    while (isBeingWatched(row.mediaItemId)) {
      if (isCancelled()) {
        await db
          .update(reencodeRequest)
          .set({ state: "queued", progress: 0, bytesPerSecond: null })
          .where(and(eq(reencodeRequest.id, row.id), eq(reencodeRequest.state, "verifying")));

        return "done";
      }

      if (!(await isStillWanted(row.id, "verifying"))) {
        await transcoder.forgetRendition(output).catch(() => false);

        return "done";
      }

      await wait(ASK_AGAIN_MS);
    }

    if ((await media.findForReencode(row.mediaItemId))?.isSplit === true) {
      await transcoder.forgetRendition(output).catch(() => false);
      await failWith(
        row.id,
        toMessage("server.reencode.refuseReencode.thisFilmIsSplitAcrossSeveral"),
      );

      return "done";
    }

    await swapIntoPlace({
      originalPath: found.path,
      encodePath: output,
      asidePath: paths.aside,
    });

    await writeFacts(row.mediaItemId, facts);

    await db
      .update(reencodeRequest)
      .set({
        state: "awaitingReview",
        asidePath: paths.aside,
        producedBytes: facts.sizeBytes,
        encodedAt: new Date(),
      })
      .where(eq(reencodeRequest.id, row.id));

    await afterChange(row.mediaItemId);

    return "done";
  };

  return {
    estimate: async (mediaIds, asked) => {
      const settings = applicableTo(asked);
      const { candidates } = await weigh(mediaIds, settings);
      const first = candidates[0];
      const nowBytes = candidates.reduce((total, one) => total + one.sizeBytes, 0);
      const added = candidates
        .filter((one) => one.refusal === null)
        .reduce((total, one) => total + (one.estimatedBytes ?? one.sizeBytes), 0);
      const kept = candidates
        .filter((one) => one.refusal !== null)
        .reduce((total, one) => total + one.sizeBytes, 0);

      const found = first === undefined ? null : await media.findForReencode(first.mediaId);

      return {
        candidates,
        nowBytes,
        afterBytes: settings.mode === "keep" ? nowBytes + added : added + kept,
        freeBytes: found === null ? null : await freeBytesFor(found.path),
        committedBytes: await committedBytes(),
        awaitingReview: await awaitingReviewCount(),
        awaitingReviewCap: await awaitingReviewCap(),
      };
    },

    start: async (mediaIds, asked, askedBy, origin: ReencodeOrigin = "admin") => {
      const settings = applicableTo(asked);
      const { candidates, subjects } = await weigh(mediaIds, settings);
      const started: Reencode[] = [];
      const refused = candidates
        .filter((one) => one.refusal !== null)
        .map((one) => ({ mediaId: one.mediaId, refusal: one.refusal }))
        .flatMap((one) => (one.refusal === null ? [] : [{ ...one, refusal: one.refusal }]));

      for (const candidate of candidates) {
        const found = subjects.get(candidate.mediaId);

        if (candidate.refusal !== null || found === undefined) {
          continue;
        }

        const id = randomUUID();
        const { output } = whereItGoes(found, settings, id);
        const facts = await readFacts(found.path).catch(() => null);

        if (facts === null) {
          refused.push({
            mediaId: candidate.mediaId,
            refusal: {
              code: "NotFound",
              detail: toMessage("server.reencode.databaseReencodeService.thatFileCouldNotBeRead"),
            },
          });

          continue;
        }

        await db.insert(reencodeRequest).values({
          id,
          mediaItemId: candidate.mediaId,
          libraryId: found.libraryId,
          mode: settings.mode,
          state: "queued",
          quality: settings.quality,
          videoCodec: settings.videoCodec,
          audio: settings.audio,
          originalPath: found.path,
          originalSizeBytes:
            found.isSplit === true ? (found.item.sizeBytes ?? facts.sizeBytes) : facts.sizeBytes,
          originalProbe: facts,
          workingPath: output,
          estimatedBytes: candidate.estimatedBytes,
          askedBy,
          container: settings.container ?? null,
          maxBitrateKbps: settings.maxBitrateKbps ?? null,
          placement: settings.placement ?? "hidden",
          origin,
        });

        const [row] = await db
          .select()
          .from(reencodeRequest)
          .where(eq(reencodeRequest.id, id))
          .limit(1);

        if (row !== undefined) {
          started.push(
            asReencode(row, {
              title: found.title,
              seriesTitle: found.seriesTitle,
              durationSeconds: found.item.durationSeconds,
            }),
          );
        }
      }

      return { started, refused };
    },

    list: async () => {
      const rows = await db
        .select()
        .from(reencodeRequest)
        .where(
          or(
            eq(reencodeRequest.origin, "admin"),
            inArray(reencodeRequest.state, [...REENCODES_STILL_TO_BE_WRITTEN]),
          ),
        )
        .orderBy(asc(reencodeRequest.askedAt));

      return Promise.all(rows.map(async (row) => asReencode(row, await titleFor(row))));
    },

    cancel: async (id) => {
      const rows = await db.select().from(reencodeRequest).where(eq(reencodeRequest.id, id));
      const row = rows[0];

      if (
        row === undefined ||
        !REENCODES_STILL_TO_BE_WRITTEN.some((state) => state === row.state)
      ) {
        return false;
      }

      await transcoder.stopRendition(row.workingPath).catch(() => false);
      await transcoder.forgetRendition(row.workingPath).catch(() => false);

      await db
        .update(reencodeRequest)
        .set({ state: "cancelled", progress: 0, bytesPerSecond: null, reviewedAt: new Date() })
        .where(eq(reencodeRequest.id, id));

      return true;
    },

    confirm: async (id) => {
      const row = await claimReview(id, "finished");

      if (row === null || row.asidePath === null) {
        return false;
      }

      await rm(row.asidePath, { force: true });

      if (row.samplePath !== null) {
        await rm(row.samplePath, { force: true });
      }

      await db
        .update(reencodeRequest)
        .set({ state: "finished", asidePath: null, samplePath: null, reviewedAt: new Date() })
        .where(eq(reencodeRequest.id, id));

      return true;
    },

    reject: async (id) => {
      const row = await claimReview(id, "rejected");

      if (row === null || row.asidePath === null) {
        return false;
      }

      try {
        await restoreOriginal({ originalPath: row.originalPath, asidePath: row.asidePath });
      } catch (error) {
        await giveBackReview(id);

        throw error;
      }

      await writeFacts(row.mediaItemId, MediaFactsSchema.parse(row.originalProbe));

      if (row.samplePath !== null) {
        await rm(row.samplePath, { force: true });
      }

      await db
        .update(reencodeRequest)
        .set({
          state: "rejected",
          asidePath: null,
          samplePath: null,
          producedBytes: null,
          reviewedAt: new Date(),
        })
        .where(eq(reencodeRequest.id, id));

      await afterChange(row.mediaItemId);

      return true;
    },

    sample: async (id) => {
      const rows = await db.select().from(reencodeRequest).where(eq(reencodeRequest.id, id));
      const row = rows[0];

      if (row === undefined) {
        return false;
      }

      const found = await media.findForReencode(row.mediaItemId);

      if (found === null) {
        return false;
      }

      const paths = reencodePathsFor(found.libraryPath, found.path, row.id);

      const planned = planReencodeSpec({
        item: found.item,
        settings: settingsOf(row),
        inputPath: found.path,
        capabilities: await capabilities(),
        forcedAccel: await forcedAccel(),
        keepsChapters: false,
      });

      if (planned.kind === "unsupported") {
        return false;
      }

      await transcoder.requestRendition({
        ...planned.request,
        durationSeconds: found.item.durationSeconds,
        outputPath: paths.sample,
        fromSeconds: Math.floor(found.item.durationSeconds * A_SCENE_WITH_MOTION),
        forSeconds: SAMPLE_SECONDS,
      });

      await db
        .update(reencodeRequest)
        .set({ samplePath: paths.sample })
        .where(eq(reencodeRequest.id, id));

      return true;
    },

    frame: async (id, side, seconds, width) => {
      const rows = await db.select().from(reencodeRequest).where(eq(reencodeRequest.id, id));
      const row = rows[0];

      if (row === undefined) {
        return null;
      }

      const path = side === "original" ? row.asidePath : row.originalPath;

      if (path === null) {
        return null;
      }

      return transcoder.readFrame({ inputPath: path, atSeconds: seconds, width }).catch(() => null);
    },

    renditionsFor: async (mediaId) => {
      const rows = await db
        .select()
        .from(mediaRendition)
        .where(eq(mediaRendition.mediaItemId, mediaId))
        .orderBy(asc(mediaRendition.createdAt));

      return rows.map((row): Rendition =>
        RenditionSchema.parse({
          ...row,
          fileName: basename(row.path),
          createdAt: row.createdAt.toISOString(),
        }),
      );
    },

    removeRendition: async (id) => {
      const rows = await db.select().from(mediaRendition).where(eq(mediaRendition.id, id));
      const row = rows[0];

      if (row === undefined) {
        return false;
      }

      await transcoder.forgetRendition(row.path).catch(() => false);
      await db.delete(mediaRendition).where(eq(mediaRendition.id, id));

      return true;
    },

    work: async (onProgress, isCancelled) => {
      await pickUpWhereItWasLeft();

      const cap = await awaitingReviewCap();
      const passedOver: string[] = [];
      let done = 0;

      for (;;) {
        if (isCancelled() || (await awaitingReviewCount()) >= cap) {
          return done;
        }

        const row = await claimTheNextOne(passedOver);

        if (row === undefined) {
          return done;
        }

        const waiting = await db
          .select({ counted: count() })
          .from(reencodeRequest)
          .where(eq(reencodeRequest.state, "queued"));

        onProgress(done, done + 1 + (waiting[0]?.counted ?? 0));

        const outcome = await encode(row, isCancelled).catch(async (error: Error) => {
          await failWith(row.id, verbatimMessage(describeFailure(error)));

          return "done" as const;
        });

        if (outcome === "deferred") {
          passedOver.push(row.id);

          continue;
        }

        done += 1;
      }
    },
  };
};

export type { CreateDatabaseReencodeServiceOptions, ReencodeMedia, ReencodeSubject };

export { createDatabaseReencodeService };
