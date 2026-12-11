const REFUSALS_BEFORE_STOPPING = 3;

type WarmingOutcome = 'warmed' | 'stopped' | 'alreadyWarming';

type AlbumWarming = {
  shown: () => Promise<readonly string[]>;
  warm: (id: string) => Promise<boolean>;
};

/**
 * Reads ahead the pages people are shown before they open one — the albums on the charts and the
 * new releases, or the library's artists — one page at a time, each once, so opening one finds it
 * already read.
 *
 * A page it could not read is left for the next time, and it stops after a few in a row, since
 * a site turning it away again and again is a site to leave alone for a while; either way it says
 * it stopped, so it is tried again sooner. It never runs twice at once.
 *
 * @param warming - What is shown, by the id each page is listed under, and how to read one ahead,
 *   saying whether it could.
 * @returns A way to read them all ahead, saying whether it did, stopped or was already doing so.
 */
const createAlbumWarmer = ({ shown, warm }: AlbumWarming) => {
  let isWarming = false;

  return async (): Promise<WarmingOutcome> => {
    if (isWarming) {
      return 'alreadyWarming';
    }

    isWarming = true;

    try {
      let refusedInARow = 0;
      let isAnyRefused = false;

      for (const id of new Set(await shown())) {
        if (await warm(id)) {
          refusedInARow = 0;
          continue;
        }

        isAnyRefused = true;
        refusedInARow += 1;

        if (refusedInARow >= REFUSALS_BEFORE_STOPPING) {
          return 'stopped';
        }
      }

      return isAnyRefused ? 'stopped' : 'warmed';
    } finally {
      isWarming = false;
    }
  };
};

export type { WarmingOutcome };

export { createAlbumWarmer };
