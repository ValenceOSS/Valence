import type { PictureFraming } from "@ValenceServer/requests/trailers/PictureFraming";
import type { TrailerAddresses } from "@ValenceServer/requests/trailers/TrailerAddresses";
import type { TrailerAnswer } from "@ValenceServer/requests/trailers/TrailerAnswer";

const KEPT_WHERE_NO_EXPIRY_IS_SAID = 3 * 60 * 60 * 1000;

const FORGOTTEN_EARLY_BY = 10 * 60 * 1000;

const FAILURE_KEPT_FOR = 24 * 60 * 60 * 1000;

const BETWEEN_PREPARED = 1000;

const LOOKED_UP_AT_ONCE = 2;

const EXPIRES = /[/?&]expire[/=](\d+)/u;

type Known = { url: string | null; until: number };

type TrailerAddressOptions = {
  ask: (youTubeId: string) => Promise<TrailerAnswer>;
  measure?: (url: string) => Promise<PictureFraming | null>;
  now?: () => number;
  wait?: (ms: number) => Promise<void>;
  onProblem?: (youTubeId: string, why: string) => void;
};

/**
 * How long a found address may be kept: until shortly before the expiry YouTube writes into it, as
 * a parameter or a part of its path, or a few hours where it writes none.
 *
 * @param url - The address.
 * @param now - The time now.
 * @returns When to forget it.
 */
const keptUntil = (url: string, now: number): number => {
  const expire = Number(EXPIRES.exec(url)?.[1]);

  return Number.isFinite(expire) && expire > 0
    ? expire * 1000 - FORGOTTEN_EARLY_BY
    : now + KEPT_WHERE_NO_EXPIRY_IS_SAID;
};

/**
 * Where each title's trailer can be streamed from, found once and kept, so a title opened twice
 * is looked up once and a page asking for the same trailer a hundred times in byte ranges asks
 * YouTube once.
 *
 * Once a title's trailer has been found, how its picture sits in its frame — the black bars a
 * widescreen film is letterboxed with — is measured once, in the background, and kept for good, so
 * a page can zoom past them.
 *
 * Two pages asking at the same moment share one lookup, and no more than two lookups run at once,
 * however many titles are asked about, so a burst of pages never starts a burst of yt-dlp. A trailer that could not be found is
 * remembered as not found for a day, so a server YouTube refuses does not go on asking. What is
 * prepared ahead — the titles on Discover — is looked up one at a time, a second apart, in the
 * background, skipping whatever is known already, so the trailer is there before anybody opens the
 * title.
 *
 * @param options - How to ask for an address and how to measure the picture there, and, for
 *   tests, the clock and the pause between prepared titles; and who to tell when one could not be
 *   found.
 * @returns The addresses.
 */
const createTrailerAddresses = ({
  ask,
  measure,
  now = Date.now,
  wait = (ms) =>
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    }),
  onProblem,
}: TrailerAddressOptions): TrailerAddresses => {
  const known = new Map<string, Known>();
  const asking = new Map<string, Promise<string | null>>();
  const framings = new Map<string, PictureFraming | null>();
  let isPreparing = false;
  let lookingUp = 0;
  const queued: (() => void)[] = [];

  const inTurn = async (youTubeId: string): Promise<TrailerAnswer> => {
    if (lookingUp >= LOOKED_UP_AT_ONCE) {
      await new Promise<void>((go) => {
        queued.push(go);
      });
    } else {
      lookingUp += 1;
    }

    try {
      return await ask(youTubeId);
    } catch (problem) {
      return { kind: "failed", why: String(problem) };
    } finally {
      const next = queued.shift();

      if (next === undefined) {
        lookingUp -= 1;
      } else {
        next();
      }
    }
  };

  const lookUp = async (
    title: string,
    readYouTubeId: () => Promise<string | null>,
  ): Promise<string | null> => {
    const youTubeId = await readYouTubeId().catch(() => null);

    if (youTubeId === null) {
      known.set(title, { url: null, until: now() + FAILURE_KEPT_FOR });

      return null;
    }

    const answer = await inTurn(youTubeId);

    if (answer.kind === "failed") {
      onProblem?.(youTubeId, answer.why);
      known.set(title, { url: null, until: now() + FAILURE_KEPT_FOR });

      return null;
    }

    known.set(title, { url: answer.url, until: keptUntil(answer.url, now()) });

    if (measure !== undefined && !framings.has(title)) {
      framings.set(title, null);
      void measure(answer.url)
        .catch(() => null)
        .then((framing) => {
          framings.set(title, framing);
        });
    }

    return answer.url;
  };

  const find: TrailerAddresses["find"] = (title, readYouTubeId) => {
    const held = known.get(title);

    if (held !== undefined && held.until > now()) {
      return Promise.resolve(held.url);
    }

    const already = asking.get(title);

    if (already !== undefined) {
      return already;
    }

    const looking = lookUp(title, readYouTubeId).finally(() => {
      asking.delete(title);
    });

    asking.set(title, looking);

    return looking;
  };

  return {
    find,
    forget: (title) => {
      known.delete(title);
    },
    framingOf: (title) => framings.get(title) ?? null,
    prepare: (titles) => {
      if (isPreparing) {
        return;
      }

      isPreparing = true;

      void (async () => {
        for (const { title, readYouTubeId } of titles) {
          const held = known.get(title);

          if (held === undefined || held.until <= now()) {
            await find(title, readYouTubeId).catch(() => null);
            await wait(BETWEEN_PREPARED);
          }
        }
      })()
        .catch(() => undefined)
        .finally(() => {
          isPreparing = false;
        });
    },
  };
};

export { createTrailerAddresses };
