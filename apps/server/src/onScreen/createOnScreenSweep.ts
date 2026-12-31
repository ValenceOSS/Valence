import { TranscoderError } from "@ValenceServer/transcoder/TranscoderClient";
import type { HeldAppearances, HeldSongs } from "@ValenceServer/onScreen/HeldOnScreen";
import type {
  OnScreenStore,
  TitleToLookThrough,
} from "@ValenceServer/onScreen/createOnScreenStore";

const UNREADABLE = 415;

const UNAVAILABLE = 503;

const LONGEST_ROUND_MS = 5 * 60 * 60 * 1000;

const GIVES_UP_AFTER = 3;

type OnScreenSweepOptions = {
  store: OnScreenStore;
  wants: () => Promise<{ faces: boolean; songs: boolean }>;
  findFaces: (title: TitleToLookThrough, correlationId: string) => Promise<HeldAppearances | null>;
  findSongs: (
    mediaId: string,
    title: TitleToLookThrough,
    correlationId: string,
  ) => Promise<HeldSongs | null>;
  isThere: (path: string) => Promise<boolean>;
  onProblem: (path: string, reason: Error) => void;
  now?: () => number;
};

type OnScreenRound = {
  correlationId: string;
  onProgress: (done: number, total: number) => void;
  isCancelled: () => boolean;
};

/**
 * Looks and listens through every film and episode that has not been yet, newest first, for as long
 * as a round may last, so a large library is covered over several nights. Faces and songs are kept
 * apart, so turning one on later does only its own work. A file that cannot be read is not tried
 * again until it changes, one the media service failed on is left for a week so it never holds up
 * the rest, and one that is not where it was, as when a drive is away, is passed over. A round ends
 * early once one of the two has failed several times running for want of the service or the web,
 * since the next title would only fail the same way.
 *
 * @param options - Where what is found is kept, which of the two are turned on, how
 *   each is found, whether a file is there, and where to say what went wrong.
 * @returns A way to run a round, answering with how many titles were looked through.
 */
const createOnScreenSweep = ({
  store,
  wants,
  findFaces,
  findSongs,
  isThere,
  onProblem,
  now = () => Date.now(),
}: OnScreenSweepOptions) => ({
  run: async ({ correlationId, onProgress, isCancelled }: OnScreenRound): Promise<number> => {
    const startedAt = now();
    const wanted = await wants();

    if (!wanted.faces && !wanted.songs) {
      return 0;
    }

    const failures = { faces: 0, songs: 0 };
    let looked = 0;

    /**
     * Finds one of the two in a title and keeps it.
     *
     * @param kind - Which of the two.
     * @param mediaId - The title.
     * @param title - What it is, and its file.
     * @param find - Finds it, or answers with nothing where it cannot be found yet.
     * @param keep - Keeps what was found.
     * @returns Whether anything was kept.
     */
    const attempt = async <Found extends HeldAppearances | HeldSongs>(
      kind: keyof typeof failures,
      mediaId: string,
      title: TitleToLookThrough,
      find: () => Promise<Found | [] | null>,
      keep: (found: Found | []) => Promise<void>,
    ): Promise<boolean> => {
      if (failures[kind] >= GIVES_UP_AFTER) {
        return false;
      }

      try {
        const found = await find();

        failures[kind] = 0;

        if (found === null) {
          return false;
        }

        await keep(found);

        return true;
      } catch (error) {
        if (!(error instanceof Error)) {
          throw error;
        }

        if (isCancelled()) {
          return false;
        }

        onProblem(title.path, error);

        if (!(error instanceof TranscoderError) || error.status === UNAVAILABLE) {
          failures[kind] += 1;
        } else if (error.status === UNREADABLE) {
          await keep([]);
        } else {
          await store.putOff(mediaId, title.foundIn, kind);
        }

        return false;
      }
    };

    const waiting = await store.waiting(wanted);

    for (const [at, mediaId] of waiting.entries()) {
      const hasGivenUp =
        (!wanted.faces || failures.faces >= GIVES_UP_AFTER) &&
        (!wanted.songs || failures.songs >= GIVES_UP_AFTER);

      if (isCancelled() || hasGivenUp || now() - startedAt >= LONGEST_ROUND_MS) {
        break;
      }

      onProgress(at, waiting.length);

      const title = await store.find(mediaId);

      if (title === null || !(await isThere(title.path))) {
        continue;
      }

      const didSongs =
        wanted.songs &&
        !title.hasSongs &&
        (await attempt(
          "songs",
          mediaId,
          title,
          () => findSongs(mediaId, title, correlationId),
          (songs) => store.keepSongs(mediaId, title.foundIn, songs),
        ));
      const didFaces =
        wanted.faces &&
        !title.hasFaces &&
        !isCancelled() &&
        (await attempt(
          "faces",
          mediaId,
          title,
          () => findFaces(title, correlationId),
          (faces) => store.keepFaces(mediaId, title.foundIn, faces),
        ));

      if (didSongs || didFaces) {
        looked += 1;
      }
    }

    onProgress(waiting.length, waiting.length);

    return looked;
  },
});

export { createOnScreenSweep };
