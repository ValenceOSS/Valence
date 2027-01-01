import { isNotExcluded } from "@ValenceServer/visibility/isNotExcluded";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { toMessage } from "@ValenceI18n/toMessage";
import { t } from "@ValenceI18n/t";
import { randomUUID } from "node:crypto";
import { isImageSubtitle } from "@ValenceCore/functions/isImageSubtitle";
import { selectAudioStream } from "@ValenceCore/functions/describeTrack";
import { and, desc, eq, inArray, lt } from "drizzle-orm";
import { chooseSource } from "@ValenceCore/functions/chooseSource";
import { compareToOriginal } from "@ValenceCore/functions/compareToOriginal";
import { describeQualityMeaning } from "@ValenceCore/functions/describeQualityMeaning";
import { estimateDownloadBytes } from "@ValenceCore/functions/estimateDownloadBytes";
import { listAvailableQualitySteps } from "@ValenceCore/functions/listAvailableQualitySteps";
import { originalLabel } from "@ValenceCore/functions/originalLabel";
import { planToSessionSpec } from "@ValenceCore/functions/planToSessionSpec";
import { savesEnough } from "@ValenceCore/functions/savesEnough";
import { sourcesOf } from "@ValenceCore/functions/sourcesOf";
import { QUALITY_STEPS } from "@ValenceContracts/schemas/QualityStep";
import { DownloadQualitySchema, DownloadStateSchema } from "@ValenceContracts/schemas/Download";
import {
  downloadHolding,
  mediaItem,
  preparedDownload,
  viewerProfile,
} from "@ValenceServer/db/Schema";
import { theEpisodesAskedFor } from "@ValenceServer/downloads/theEpisodesAskedFor";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { Transcoder } from "@ValenceServer/transcoder/TranscoderClient";
import type { Download, DownloadQuality, Holding } from "@ValenceContracts/schemas/Download";
import type {
  DownloadOffer,
  DownloadService,
  FollowedDownload,
} from "@ValenceServer/downloads/DownloadService";
import type { MediaForDownload } from "@ValenceServer/downloads/MediaForDownload";

const DOWNLOAD_NAME = "download.mp4";

const SEGMENT_SECONDS = 4;

/**
 * Reads back what a column says the rung was.
 *
 * A column holds text, and text is not a promise. Anything the table cannot be read as falls back
 * to the original rather than throwing: a row written by a newer Valence, or edited by hand, should
 * leave somebody looking at a download they can still delete rather than at a page that will not
 * load.
 *
 * @param stored - What the column holds.
 * @returns The rung, or the original where it is not one.
 */
const qualityOf = (stored: string): DownloadQuality =>
  DownloadQualitySchema.safeParse(stored).data ?? "original";

type CreateDownloadServiceOptions = {
  db: AnyValenceDatabase;
  media: MediaForDownload;
  transcoder: Pick<
    Transcoder,
    "requestDownload" | "readDownloadFile" | "forgetDownload" | "stopDownload"
  >;
  capabilities: () => Promise<Parameters<typeof planToSessionSpec>[0]["capabilities"]>;
  forcedAccel?: () => Promise<string>;
};

/**
 * Reads a stored row back as the thing the API talks in.
 *
 * @param row - What the table holds.
 * @param title - What the item is called.
 * @returns The download.
 */
const asDownload = (
  row: typeof preparedDownload.$inferSelect,
  title: string,
  series: { id: string; title: string } | null,
): Download => ({
  id: row.id,
  mediaId: row.mediaItemId,
  seriesId: series?.id ?? null,
  seriesTitle: series?.title ?? null,
  title,
  quality: qualityOf(row.quality),
  audioLanguages: row.audioLanguages,
  state: DownloadStateSchema.safeParse(row.state).data ?? "preparing",
  progress: row.progress / 100,
  bytesPerSecond: row.bytesPerSecond,
  secondsLeft: row.secondsLeft,
  sizeBytes: row.sizeBytes,
  failure: row.failure,
  askedFrom: row.askedFromClientId,
  askedAt: row.askedAt.toISOString(),
  readyAt: row.readyAt?.toISOString() ?? null,
});

/**
 * Everything about preparing whole files for people to keep.
 *
 * A prepared file belongs to the server rather than to the person who asked for it. Two devices
 * wanting the same rendition share one, which is why what identifies it is what it contains rather
 * than who asked — and why forgetting somebody's download does not delete the file if somebody else
 * is still pointing at it.
 *
 * @param options - The database, the library, the media service, and what this machine can encode.
 * @returns The service.
 */
const createDownloadService = ({
  db,
  media,
  transcoder,
  capabilities,
  forcedAccel,
}: CreateDownloadServiceOptions): DownloadService => {
  /**
   * Plans the file a download is made from, which is one any device can keep rather than one the
   * device asking could stream.
   *
   * @param found - The item and where it lives.
   * @param quality - The quality asked for.
   * @returns The file to make it from and what is done to it, or null where none will do.
   */
  const planToKeep = (
    found: NonNullable<Awaited<ReturnType<MediaForDownload["findForPlayback"]>>>,
    quality: DownloadQuality,
  ) =>
    chooseSource({
      sources: sourcesOf(found),
      profile: media.keepingProfile(),
      requestedQuality: quality,
      neverSmaller: true,
      preferredAudioLanguage: found.defaultAudioLanguage ?? null,
    });

  /**
   * What the transcoder should be asked for, and what to call the result.
   *
   * @param mediaId - The item.
   * @param quality - Which rung, or the original.
   * @param audioLanguages - Which sound to carry.
   * @returns The request, or nothing where the item is gone.
   */
  const requestFor = async (
    mediaId: string,
    quality: DownloadQuality,
    audioLanguages: string[],
  ) => {
    const found = await media.findForPlayback(mediaId);

    if (found === null) {
      return null;
    }

    const chosen = planToKeep(found, quality);

    if (chosen === null) {
      return null;
    }

    const source = chosen.source.item;

    const spec = planToSessionSpec({
      plan: chosen.plan,
      inputPath: chosen.source.path,
      sourceRange: source.videoRange,
      sourceRangeBase: source.videoRangeBase ?? null,
      sourceSize: [source.width, source.height],
      sourceVideoCodec: source.videoCodec,
      sourceBitDepth: source.videoBitDepth,
      sourceIsInterlaced: source.videoIsInterlaced,
      sourcePixelAspect: source.videoPixelAspect ?? null,
      imageSubtitleIndexes: source.subtitleStreams
        .filter((stream) => isImageSubtitle(stream.format))
        .map((stream) => stream.index),
      subtitleIndexes: source.subtitleStreams.map((stream) => stream.index),
      capabilities: await capabilities(),
      ...(forcedAccel === undefined ? {} : { forcedAccel: await forcedAccel() }),
      startSeconds: 0,
      segmentSeconds: SEGMENT_SECONDS,
      container: "fmp4",
    });

    if (spec.kind !== "ok") {
      return null;
    }

    const natural = selectAudioStream(source.audioStreams, found.defaultAudioLanguage ?? null);
    const wanted =
      audioLanguages.length === 0
        ? natural === undefined
          ? []
          : [natural]
        : source.audioStreams.filter((stream) => audioLanguages.includes(stream.language ?? ""));

    return {
      title: found.item.title,
      request: {
        spec: spec.spec,
        durationSeconds: source.durationSeconds,
        audioStreamIndexes: (wanted.length === 0 ? source.audioStreams.slice(0, 1) : wanted).map(
          (stream) => stream.index,
        ),
        subtitleStreamIndexes: source.subtitleStreams
          .filter((stream) => !isImageSubtitle(stream.format))
          .map((stream) => stream.index),
        generation: found.generation,
      },
    };
  };

  /**
   * Reads a stored row back with what the item is called, which the table does not hold.
   *
   * @param row - What the table holds.
   * @returns The download.
   */
  const describe = async (row: typeof preparedDownload.$inferSelect): Promise<Download> =>
    asDownload(
      row,
      (await media.titleOf(row.mediaItemId)) ?? t("common.something"),
      await media.seriesOf(row.mediaItemId),
    );

  /**
   * How a download's size reads against the file it would be made from, including where it would
   * be no smaller at all.
   *
   * @param bytes - What the download would cost.
   * @param originalBytes - What the file itself costs.
   * @returns The comparison in words, or nothing where the file's own size is not known.
   */
  const againstTheOriginal = (bytes: number, originalBytes: number): string | null => {
    if (originalBytes <= 0) {
      return null;
    }

    if (bytes > originalBytes) {
      return t("server.downloads.downloadService.biggerThanTheOriginal");
    }

    return savesEnough(bytes, originalBytes)
      ? compareToOriginal(bytes, originalBytes)
      : t("common.aboutTheSameSizeAsThe");
  };

  /**
   * How large a download of one quality would be, from the same plan the file would be made to.
   *
   * @param found - The item, where it lives and how large it is.
   * @param quality - The quality asked for.
   * @returns The size in bytes, or nothing where it cannot be worked out.
   */
  const sizeOfADownload = (
    found: NonNullable<Awaited<ReturnType<MediaForDownload["findForPlayback"]>>>,
    quality: DownloadQuality,
  ): number | null => {
    const chosen = planToKeep(found, quality);

    if (chosen === null) {
      return null;
    }

    return estimateDownloadBytes({
      plan: chosen.plan,
      source: chosen.source.item,
      sizeBytes: chosen.source.isOriginal ? found.sizeBytes : (chosen.source.item.sizeBytes ?? 0),
    });
  };

  const service: DownloadService = {
    offer: async (mediaId): Promise<DownloadOffer | null> => {
      const found = await media.findForPlayback(mediaId);

      if (found === null) {
        return null;
      }

      const { item } = found;
      const asIs = planToKeep(found, "original")?.plan;

      const original = {
        quality: "original" as const,
        label: originalLabel(item),
        meaning: describeQualityMeaning("original"),
        bytes: found.sizeBytes > 0 ? found.sizeBytes : null,
        comparison: null,
        wouldTranscode: asIs?.video.kind === "transcode" || asIs?.audio.kind === "transcode",
        savesSpace: true,
      };

      const rungs = listAvailableQualitySteps(item).map((id) => {
        const bytes = sizeOfADownload(found, id);

        return {
          quality: id,
          label: QUALITY_STEPS.find((step) => step.id === id)?.label ?? id,
          meaning: describeQualityMeaning(id),
          bytes,
          comparison: bytes === null ? null : againstTheOriginal(bytes, found.sizeBytes),
          wouldTranscode: true,
          savesSpace: bytes === null || found.sizeBytes <= 0 || savesEnough(bytes, found.sizeBytes),
        };
      });

      return { mediaId, title: item.title, episodes: 1, options: [original, ...rungs] };
    },

    offerSeries: async (seriesId, deviceProfile, mediaIds): Promise<DownloadOffer | null> => {
      const episodes = theEpisodesAskedFor(await media.episodesOf(seriesId), mediaIds);
      const first = episodes[0];

      if (first === undefined) {
        return null;
      }

      const each = await Promise.all(
        episodes.map(async (episode) => service.offer(episode.id, deviceProfile)),
      );

      const found = each.filter((one) => one !== null);
      const sample = found[0];

      if (sample === undefined) {
        return null;
      }

      const series = await media.seriesOf(first.id);

      return {
        mediaId: first.id,
        title: series?.title ?? sample.title,
        episodes: found.length,
        options: sample.options.map((option) => {
          const totalOf = (quality: DownloadQuality) =>
            found.reduce<number | null>((running, one) => {
              const its = one.options.find((other) => other.quality === quality)?.bytes ?? null;

              return running === null || its === null ? null : running + its;
            }, 0);

          const bytes = totalOf(option.quality);
          const originals = totalOf("original");

          const isComparable =
            option.quality !== "original" && bytes !== null && originals !== null;

          return {
            ...option,
            bytes,
            comparison: isComparable ? againstTheOriginal(bytes, originals) : null,
            savesSpace: isComparable ? savesEnough(bytes, originals) : true,
          };
        }),
      };
    },

    ask: async (profileId, clientId, mediaId, quality, audioLanguages) => {
      const asked = await requestFor(mediaId, quality, audioLanguages);

      if (asked === null) {
        return null;
      }

      const tryIt = () =>
        transcoder.requestDownload(asked.request).catch((problem: Error) => problem.message);
      const first = await tryIt();
      const file =
        typeof first !== "string" && (first.failure ?? null) !== null ? await tryIt() : first;

      const refused = typeof file === "string";
      const refusal =
        typeof file === "string"
          ? toMessage("server.downloads.downloadService.theMediaServiceWouldNotStart", {
              reason: verbatimMessage(file),
            })
          : null;

      const existing = await db
        .select()
        .from(preparedDownload)
        .where(
          and(
            eq(preparedDownload.profileId, profileId),
            eq(preparedDownload.mediaItemId, mediaId),
            eq(preparedDownload.quality, quality),
          ),
        )
        .limit(1);

      const held = existing[0];

      if (held !== undefined) {
        await db
          .update(preparedDownload)
          .set({
            ...(clientId === null ? {} : { askedFromClientId: clientId }),
            ...(refused
              ? {
                  state: "failed",
                  failure: refusal,
                }
              : {
                  renditionId: file.id,
                  state: file.isReady ? "ready" : "preparing",
                  progress: file.progress,
                  bytesPerSecond: file.bytesPerSecond ?? null,
                  secondsLeft: file.isReady ? null : (file.secondsLeft ?? null),
                  sizeBytes: file.sizeBytes ?? null,
                  failure: null,
                  readyAt: file.isReady ? new Date() : null,
                }),
          })
          .where(eq(preparedDownload.id, held.id));

        const [updated] = await db
          .select()
          .from(preparedDownload)
          .where(eq(preparedDownload.id, held.id))
          .limit(1);

        return updated === undefined
          ? null
          : asDownload(updated, asked.title, await media.seriesOf(mediaId));
      }

      const madeId = randomUUID();

      await db.insert(preparedDownload).values({
        id: madeId,
        profileId,
        mediaItemId: mediaId,
        quality,
        audioLanguages,
        askedFromClientId: clientId,
        renditionId: refused ? "" : file.id,
        state: refused ? "failed" : file.isReady ? "ready" : "preparing",
        progress: refused ? 0 : file.progress,
        bytesPerSecond: refused || file.isReady ? null : (file.bytesPerSecond ?? null),
        secondsLeft: refused || file.isReady ? null : (file.secondsLeft ?? null),
        sizeBytes: refused ? null : (file.sizeBytes ?? null),
        ...(refused ? { failure: refusal } : {}),
        ...(!refused && file.isReady ? { readyAt: new Date() } : {}),
      });

      const [made] = await db
        .select()
        .from(preparedDownload)
        .where(eq(preparedDownload.id, madeId))
        .limit(1);

      return made === undefined
        ? null
        : asDownload(made, asked.title, await media.seriesOf(mediaId));
    },

    askForSeries: async (profileId, clientId, seriesId, quality, audioLanguages, mediaIds) => {
      const episodes = theEpisodesAskedFor(await media.episodesOf(seriesId), mediaIds);
      const asked: Download[] = [];

      for (const episode of episodes) {
        const one = await service.ask(profileId, clientId, episode.id, quality, audioLanguages);

        if (one !== null) {
          asked.push(one);
        }
      }

      return asked;
    },

    pause: async (profileId, id) => {
      const rows = await db
        .select()
        .from(preparedDownload)
        .where(and(eq(preparedDownload.profileId, profileId), eq(preparedDownload.id, id)))
        .limit(1);

      const row = rows[0];

      if (row === undefined || row.state === "ready") {
        return;
      }

      await transcoder.stopDownload(row.renditionId).catch(() => false);

      await db
        .update(preparedDownload)
        .set({ state: "paused", bytesPerSecond: null, secondsLeft: null })
        .where(eq(preparedDownload.id, id));
    },

    resume: async (profileId, id) => {
      const rows = await db
        .select()
        .from(preparedDownload)
        .where(and(eq(preparedDownload.profileId, profileId), eq(preparedDownload.id, id)))
        .limit(1);

      const row = rows[0];

      if (row === undefined || row.state !== "paused") {
        return;
      }

      await db
        .update(preparedDownload)
        .set({ state: "queued", failure: null })
        .where(eq(preparedDownload.id, id));

      await service.ask(
        profileId,
        row.askedFromClientId,
        row.mediaItemId,
        qualityOf(row.quality),
        row.audioLanguages,
      );
    },

    list: async (profileId) => {
      const rows = await db
        .select()
        .from(preparedDownload)
        .where(eq(preparedDownload.profileId, profileId))
        .orderBy(desc(preparedDownload.askedAt));

      return Promise.all(rows.map(describe));
    },

    find: async (id) => {
      const [row] = await db
        .select()
        .from(preparedDownload)
        .where(eq(preparedDownload.id, id))
        .limit(1);

      return row === undefined ? null : describe(row);
    },

    follow: async () => {
      const rows = await db
        .select({ row: preparedDownload, accountId: viewerProfile.userId })
        .from(preparedDownload)
        .innerJoin(viewerProfile, eq(viewerProfile.id, preparedDownload.profileId))
        .where(inArray(preparedDownload.state, ["queued", "preparing"]));
      const followed: FollowedDownload[] = [];

      for (const { row, accountId } of rows) {
        const asked = await requestFor(row.mediaItemId, qualityOf(row.quality), row.audioLanguages);
        const file =
          asked === null ? null : await transcoder.requestDownload(asked.request).catch(() => null);

        if (asked !== null && file === null) {
          continue;
        }

        const problem = file?.failure ?? null;
        const change =
          asked === null || file === null
            ? {
                state: "failed",
                failure: toMessage("server.downloads.downloadService.itIsNoLongerInThe"),
                bytesPerSecond: null,
                secondsLeft: null,
              }
            : problem !== null
              ? {
                  state: "failed",
                  failure: toMessage(
                    "server.downloads.downloadService.theMediaServiceCouldNotPrepare",
                  ),
                  bytesPerSecond: null,
                  secondsLeft: null,
                }
              : {
                  state: file.isReady ? "ready" : "preparing",
                  progress: file.progress,
                  bytesPerSecond: file.isReady ? null : (file.bytesPerSecond ?? null),
                  secondsLeft: file.isReady ? null : (file.secondsLeft ?? null),
                  sizeBytes: file.sizeBytes ?? null,
                  ...(file.isReady ? { readyAt: new Date() } : {}),
                };

        const isTheSame =
          change.state === row.state &&
          ("progress" in change ? change.progress === row.progress : true) &&
          change.bytesPerSecond === row.bytesPerSecond &&
          change.secondsLeft === row.secondsLeft;

        if (isTheSame) {
          continue;
        }

        await db.update(preparedDownload).set(change).where(eq(preparedDownload.id, row.id));

        const [updated] = await db
          .select()
          .from(preparedDownload)
          .where(eq(preparedDownload.id, row.id))
          .limit(1);

        if (updated !== undefined) {
          followed.push({
            profileId: row.profileId,
            accountId,
            download: await describe(updated),
            isNowReady: updated.state === "ready",
            problem: problem === null ? null : verbatimMessage(problem),
          });
        }
      }

      return followed;
    },

    readFile: async (profileId, id, range) => {
      const rows = await db
        .select({
          renditionId: preparedDownload.renditionId,
          mediaItemId: preparedDownload.mediaItemId,
        })
        .from(preparedDownload)
        .where(
          and(
            eq(preparedDownload.profileId, profileId),
            eq(preparedDownload.id, id),
            eq(preparedDownload.state, "ready"),
          ),
        )
        .limit(1);
      const row = rows[0];

      if (row === undefined || row.renditionId === "") {
        return null;
      }

      const file = await transcoder
        .readDownloadFile(row.renditionId, DOWNLOAD_NAME, range)
        .catch(() => null);

      return file === null
        ? null
        : { file, title: (await media.titleOf(row.mediaItemId)) ?? t("common.download") };
    },

    forget: async (profileId, id) => {
      const rows = await db
        .select()
        .from(preparedDownload)
        .where(and(eq(preparedDownload.profileId, profileId), eq(preparedDownload.id, id)))
        .limit(1);

      const row = rows[0];

      if (row === undefined) {
        return;
      }

      await db.delete(preparedDownload).where(eq(preparedDownload.id, id));

      const others = await db
        .select({ id: preparedDownload.id })
        .from(preparedDownload)
        .where(eq(preparedDownload.renditionId, row.renditionId))
        .limit(1);

      if (others.length === 0 && row.renditionId !== "") {
        await transcoder.forgetDownload(row.renditionId).catch(() => false);
      }
    },

    clearOutBefore: async (cutoff) => {
      const cleared = await db.transaction(async (tx) => {
        const found = await tx
          .select({ id: preparedDownload.id, renditionId: preparedDownload.renditionId })
          .from(preparedDownload)
          .where(
            and(
              inArray(preparedDownload.state, ["ready", "failed"]),
              lt(preparedDownload.askedAt, cutoff),
            ),
          )
          .for("update");

        if (found.length > 0) {
          await tx.delete(preparedDownload).where(
            inArray(
              preparedDownload.id,
              found.map((row) => row.id),
            ),
          );
        }

        return found;
      });

      const renditions = [
        ...new Set(
          cleared.map((row) => row.renditionId).filter((renditionId) => renditionId !== ""),
        ),
      ];
      const stillWanted =
        renditions.length === 0
          ? []
          : await db
              .select({ renditionId: preparedDownload.renditionId })
              .from(preparedDownload)
              .where(inArray(preparedDownload.renditionId, renditions));
      const wanted = new Set(stillWanted.map((row) => row.renditionId));

      await Promise.all(
        renditions
          .filter((renditionId) => !wanted.has(renditionId))
          .map((renditionId) => transcoder.forgetDownload(renditionId).catch(() => false)),
      );

      return cleared.length;
    },

    hold: async (profileId, clientId, mediaId, quality) => {
      const [stillHere] = await db
        .select({ id: mediaItem.id })
        .from(mediaItem)
        .where(and(eq(mediaItem.id, mediaId), isNotExcluded()))
        .limit(1);

      if (stillHere === undefined) {
        return;
      }

      await insertUnlessPresent(db, downloadHolding, {
        values: [{ id: randomUUID(), profileId, clientId, mediaItemId: mediaId, quality }],
        target: [
          downloadHolding.profileId,
          downloadHolding.clientId,
          downloadHolding.mediaItemId,
          downloadHolding.quality,
        ],
      });
    },

    release: async (profileId, clientId, mediaId, quality) => {
      await db
        .delete(downloadHolding)
        .where(
          and(
            eq(downloadHolding.profileId, profileId),
            eq(downloadHolding.clientId, clientId),
            eq(downloadHolding.mediaItemId, mediaId),
            eq(downloadHolding.quality, quality),
          ),
        );
    },

    held: async (profileId): Promise<Holding[]> => {
      const rows = await db
        .select()
        .from(downloadHolding)
        .where(eq(downloadHolding.profileId, profileId))
        .orderBy(desc(downloadHolding.heldAt));

      return rows.map((row) => ({
        mediaId: row.mediaItemId,
        quality: qualityOf(row.quality),
        heldAt: row.heldAt.toISOString(),
      }));
    },
  };

  return service;
};

export type { CreateDownloadServiceOptions };

export { createDownloadService };
