import type { ChapterSettings } from "@ValenceContracts/schemas/ChapterSettings";
import type { CreditFrame } from "@ValenceServer/transcoder/TranscoderClient";
import type {
  ChapterFindingStore,
  VideoToSplit,
} from "@ValenceServer/chapters/ChapterFindingStore";
import { findAudiobookChapters } from "@ValenceServer/chapters/findAudiobookChapters";
import type { AudiobookChapterMeans } from "@ValenceServer/chapters/findAudiobookChapters";
import { lastsAsLong } from "@ValenceServer/chapters/lastsAsLong";
import { splitAtScenes } from "@ValenceServer/chapters/splitAtScenes";

const SHORTEST_SPLIT_SECONDS = 15 * 60;

const READ_AGAIN_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

const FAILURES_BEFORE_GIVING_UP = 3;

type ChapterFinderOptions = Pick<
  AudiobookChapterMeans,
  "readContents" | "lookUp" | "onProblem" | "now"
> & {
  store: ChapterFindingStore;
  readSettings: () => Promise<ChapterSettings>;
  readListener: () => Promise<AudiobookChapterMeans["hear"]>;
  readLooks: ((path: string) => Promise<CreditFrame[]>) | null;
};

type ChapterFinderRun = {
  isCancelled: () => boolean;
  untilResumed: () => Promise<void>;
  onProgress: (done: number, total: number) => void;
};

/**
 * Makes what goes through the libraries finding chapters: titles for audiobooks whose files name
 * none, and, where an administrator asked for it, chapters for films and episodes that have none. A video
 * that could not be read is left for a month once another could be, and three in a row end the run,
 * since then it is the media service that is not answering.
 *
 * @param options - What still wants chapters, the ways of finding them and the server's settings.
 * @returns A way to run it, which says how many audiobooks were named and videos split.
 */
const createChapterFinder = ({
  store,
  readSettings,
  readContents,
  lookUp,
  readListener,
  readLooks,
  now,
  onProblem,
}: ChapterFinderOptions) => ({
  run: async ({
    isCancelled,
    untilResumed,
    onProgress,
  }: ChapterFinderRun): Promise<{ named: number; split: number }> => {
    const settings = await readSettings();
    const audiobookIds = await store.audiobookIds();
    const ebooks = audiobookIds.length === 0 ? [] : await store.ebooks();
    const hear = settings.listens
      ? await readListener().catch((error: Error) => {
          onProblem("", error.message);

          return null;
        })
      : null;
    const videos = (readLooks === null ? [] : await store.videos(settings.splitsAtScenes)).filter(
      ({ durationSeconds, found }) =>
        durationSeconds >= SHORTEST_SPLIT_SECONDS &&
        (found === null ||
          !lastsAsLong(durationSeconds, found.lastsSeconds) ||
          (found.tried.length === 0 &&
            now().getTime() - Date.parse(found.lookedAt) >= READ_AGAIN_AFTER_MS)),
    );
    const total = audiobookIds.length + videos.length;
    let done = 0;
    let named = 0;
    let split = 0;

    for (const bookId of audiobookIds) {
      await untilResumed();

      if (isCancelled()) {
        return { named, split };
      }

      const audiobook = await store.audiobook(bookId);
      const found =
        audiobook === null
          ? null
          : await findAudiobookChapters(audiobook, ebooks, {
              settings,
              readContents,
              lookUp,
              hear,
              isCancelled,
              untilResumed,
              now,
              onProblem,
            });

      if (found !== null) {
        await store.keepForBook(bookId, found);
        named += found.chapters.length > 0 ? 1 : 0;
      }

      done += 1;
      onProgress(done, total);
    }

    let unread: VideoToSplit[] = [];

    for (const video of videos) {
      await untilResumed();

      if (isCancelled() || readLooks === null) {
        return { named, split };
      }

      const looks = await readLooks(video.path).catch((error: Error) => {
        onProblem(video.path, error.message);

        return null;
      });

      if (looks === null) {
        unread = [...unread, video];

        if (unread.length >= FAILURES_BEFORE_GIVING_UP) {
          return { named, split };
        }
      } else {
        const chapters = splitAtScenes(looks, video.durationSeconds);

        await store.keepForMedia(video.id, {
          foundBy: chapters.length === 0 ? null : "scenes",
          tried: ["scenes"],
          lookedAt: now().toISOString(),
          lastsSeconds: video.durationSeconds,
          chapters,
        });
        split += chapters.length > 0 ? 1 : 0;

        for (const failed of unread) {
          await store.keepForMedia(failed.id, {
            foundBy: null,
            tried: [],
            lookedAt: now().toISOString(),
            lastsSeconds: failed.durationSeconds,
            chapters: [],
          });
        }

        unread = [];
      }

      done += 1;
      onProgress(done, total);
    }

    return { named, split };
  },
});

export { createChapterFinder };
