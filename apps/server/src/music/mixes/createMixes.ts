import { buildMixes } from "@ValenceServer/music/mixes/buildMixes";
import { buildBlends } from "@ValenceServer/music/mixes/buildBlends";
import type { CatalogueSong, MusicService } from "@ValenceServer/music/MusicService";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { Mix } from "@ValenceServer/music/mixes/Mix";
import type { MusicPlays, PlayCount } from "@ValenceServer/music/mixes/MusicPlays";

const DAY_MS = 86_400_000;

const TRY_AGAIN_AFTER_MS = 10 * 60_000;

type Mixes = {
  list: (viewer: Viewer) => Promise<Mix[]>;
  read: (viewer: Viewer, mixId: string) => Promise<Mix | null>;
  prepare: (viewer: Viewer) => Promise<void>;
  forget: (profileId: string) => void;
  forgetEveryone: () => number;
};

type MixesOptions = {
  music: Pick<MusicService, "listCatalogue" | "listLiked">;
  plays: MusicPlays;
  suggest?: (material: {
    songs: readonly CatalogueSong[];
    lately: readonly PlayCount[];
    seed: string;
    profileId: string;
  }) => Promise<Mix[]>;
  household?: (accountId: string) => Promise<{ id: string; name: string }[]>;
  onSuggested?: (accountId: string, profileId: string) => void;
  now?: () => number;
  onMade?: (profileId: string, mixes: number) => void;
};

/**
 * The mixes Valence makes for each profile, made once a day and kept until the next: the music a
 * profile may hear changes rarely and what it has heard slowly, so remaking them on every look
 * would cost a reading of the whole library for the same answer.
 *
 * Only a profile has mixes — a guest on a share link or the server itself has none — and what a
 * profile may hear is read through the same visibility as the rest of the library.
 *
 * @param music - Where the songs a profile may hear, and those it likes, are read from.
 * @param plays - What each profile has heard.
 * @param suggest - Makes the mixes that reach beyond the library. Asking the web for them takes a
 *   while, so they are made beside the rest rather than before them: the mixes made from the library
 *   are there at once, and these join them once they are ready. Where they could not be made they
 *   are tried again ten minutes on, the next time the mixes are asked for.
 * @param household - The profiles on an account, for the Blends each profile has with the others.
 * @param onSuggested - Told whose mixes from beyond the library have just arrived, so a page
 *   showing them can read them again rather than wait to be refreshed.
 * @param now - The clock.
 * @param onMade - Told whose mixes have just been made, and how many there are.
 * @returns The mixes.
 */
const createMixes = ({
  music,
  plays,
  suggest = () => Promise.resolve([]),
  household = () => Promise.resolve([]),
  onSuggested,
  now = Date.now,
  onMade = () => undefined,
}: MixesOptions): Mixes => {
  const made = new Map<string, { day: number; mixes: Promise<Mix[]> }>();
  const reachedBeyond = new Map<
    string,
    { day: number; mixes: Mix[]; failedAt: number | null; tryAgain: () => void }
  >();

  const reach = (
    accountId: string,
    profileId: string,
    day: number,
    material: Parameters<typeof suggest>[0],
  ): void => {
    const tryAgain = () => {
      reach(accountId, profileId, day, material);
    };

    reachedBeyond.set(profileId, { day, mixes: [], failedAt: null, tryAgain });
    void suggest(material).then(
      (suggested) => {
        if (made.get(profileId)?.day === day) {
          reachedBeyond.set(profileId, { day, mixes: suggested, failedAt: null, tryAgain });
          onSuggested?.(accountId, profileId);
        }
      },
      () => {
        if (made.get(profileId)?.day === day) {
          reachedBeyond.set(profileId, { day, mixes: [], failedAt: now(), tryAgain });
        }
      },
    );
  };

  const own = (viewer: Viewer): Promise<Mix[]> => {
    if (viewer.kind !== "account" || viewer.profileId === null) {
      return Promise.resolve([]);
    }

    const { profileId } = viewer;
    const at = now();
    const day = Math.floor(at / DAY_MS);
    const kept = made.get(profileId);

    if (kept !== undefined && kept.day === day) {
      return kept.mixes;
    }

    const mixes = Promise.all([
      music.listCatalogue(viewer),
      music.listLiked(viewer),
      plays.countsSince(profileId, at - 90 * DAY_MS),
      plays.countsSince(profileId, at - 365 * DAY_MS),
      household(viewer.accountId).then(async (profiles) =>
        Promise.all(
          profiles
            .filter((one) => one.id !== profileId)
            .map(async (one) => ({
              ...one,
              lately: await plays.countsSince(one.id, at - 90 * DAY_MS),
            })),
        ),
      ),
    ]).then(([songs, liked, lately, overTheYear, others]) => {
      const seed = `${profileId}:${day.toString()}`;

      reach(viewer.accountId, profileId, day, { songs, lately, seed, profileId });

      const ready = [
        ...buildMixes({
          songs,
          lately,
          overTheYear,
          liked: new Set(liked.map((track) => track.id)),
          nowMs: at,
          seed,
        }),
        ...buildBlends({ songs, mine: lately, others, seed }),
      ];

      onMade(profileId, ready.length);

      return ready;
    });

    made.set(profileId, { day, mixes });
    mixes.catch(() => {
      made.delete(profileId);
    });

    return mixes;
  };

  const list = async (viewer: Viewer): Promise<Mix[]> => {
    const mixes = await own(viewer);
    const beyond =
      viewer.kind === "account" && viewer.profileId !== null
        ? reachedBeyond.get(viewer.profileId)
        : undefined;

    if (
      beyond !== undefined &&
      beyond.failedAt !== null &&
      now() - beyond.failedAt >= TRY_AGAIN_AFTER_MS
    ) {
      beyond.tryAgain();
    }

    return beyond === undefined || beyond.day !== Math.floor(now() / DAY_MS)
      ? mixes
      : [...mixes, ...beyond.mixes];
  };

  return {
    list,
    read: async (viewer, mixId) => (await list(viewer)).find((mix) => mix.id === mixId) ?? null,
    prepare: async (viewer) => {
      await own(viewer).catch(() => undefined);
    },
    forget: (profileId) => {
      made.delete(profileId);
      reachedBeyond.delete(profileId);
    },
    forgetEveryone: () => {
      const forgotten = made.size;

      made.clear();
      reachedBeyond.clear();

      return forgotten;
    },
  };
};

export type { Mixes };

export { createMixes };
