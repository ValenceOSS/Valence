const HEARD_FOR_MS = 25_000;

type EpisodesHeard = {
  heard: (profileId: string, episode: string) => void;
  of: (profileId: string) => string | null;
};

/**
 * Which podcast episode each profile is listening to, as its player says how far through it is
 * every few seconds while it plays, named by the address its sound comes from where that is known,
 * so it matches an episode played through the server. An episode is mostly played straight from
 * where it is published, so these are all the server hears of it; one not heard of for a little
 * while is taken to have stopped.
 *
 * @param now - The time, in milliseconds.
 * @returns What notes and reads them.
 */
const createEpisodesHeard = (now: () => number = Date.now): EpisodesHeard => {
  const heard = new Map<string, { episode: string; at: number }>();

  return {
    heard: (profileId, episode) => {
      heard.set(profileId, { episode, at: now() });
    },
    of: (profileId) => {
      const last = heard.get(profileId);

      if (last === undefined) {
        return null;
      }

      if (now() - last.at > HEARD_FOR_MS) {
        heard.delete(profileId);

        return null;
      }

      return last.episode;
    },
  };
};

export type { EpisodesHeard };

export { createEpisodesHeard };
