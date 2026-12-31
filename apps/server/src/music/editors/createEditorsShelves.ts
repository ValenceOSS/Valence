import type { EditorsPlaylist, EditorsShelf } from "@ValenceContracts/schemas/MusicEditors";
import type { EditorsShelvesFile } from "@ValenceServer/music/editors/createEditorsShelvesFile";

const KEPT_MS = 6 * 60 * 60 * 1000;

const READ_AT_ONCE = 4;

type EditorsShelves = {
  read: () => Promise<EditorsShelf[]>;
  find: (url: string) => Promise<EditorsPlaylist | null>;
  learnLead: (url: string, lead: string) => Promise<void>;
  warm: () => Promise<void>;
  renew: (watch?: {
    onProgress?: (done: number, total: number) => void;
    isCancelled?: () => boolean;
  }) => Promise<{ shelves: number; playlists: number; withLeads: number }>;
};

/**
 * The rows of playlists the catalogues' editors are showing, Apple Music's first — its seasons'
 * rows among them as the seasons turn — and Deezer's most played only where Apple gave none, kept
 * for six hours so the catalogues are not asked on every visit. Asking twice at once asks once,
 * and rows older than six hours are given at once while fresh ones are read out of sight, so
 * nobody waits on the catalogues once they have been read. Each playlist's lead artist — whoever
 * has the most of its songs, whose picture its cover is drawn from — and its cover are read
 * afterwards, a few playlists at a time out of sight, and remembered, so the rows gain them as
 * they are found; renewing them keeps each lead until a new one is found, and a lead worked out
 * from songs already read, as when somebody opens the playlist, can be told to it straight away. Where a file is given, the rows and their lead artists are kept in it, so a
 * restart picks up where the last run left off. Warming it reads everything before anybody asks.
 *
 * @param options - How to read Apple's rows for this server's country and Deezer's, a playlist's
 *   lead artist and its cover, where to keep them, and the time.
 * @returns The rows.
 */
const createEditorsShelves = ({
  readApple,
  readDeezer,
  readCountry,
  readLeadArtist = () => Promise.resolve(null),
  readCover = () => Promise.resolve(),
  file,
  now = Date.now,
  onRead = () => undefined,
}: {
  readApple: (country: string) => Promise<EditorsShelf[]>;
  readDeezer: () => Promise<EditorsShelf | null>;
  readCountry: () => Promise<string>;
  readLeadArtist?: (playlist: EditorsPlaylist) => Promise<string | null>;
  readCover?: (playlist: EditorsPlaylist) => Promise<void>;
  file?: EditorsShelvesFile;
  now?: () => number;
  onRead?: (shelves: number, playlists: number) => void;
}): EditorsShelves => {
  let kept: { shelves: EditorsShelf[]; at: number } | null = null;
  let reading: Promise<EditorsShelf[]> | null = null;
  let isFindingLeads = false;
  const leads = new Map<string, string | null>();
  const covered = new Set<string>();
  let loading: Promise<void> | null = null;

  /**
   * Writes what is known to the file, where there is one.
   */
  const save = async (): Promise<void> => {
    if (file !== undefined && kept !== null) {
      await file.save({ ...kept, leads: Object.fromEntries(leads) }).catch(() => undefined);
    }
  };

  /**
   * Takes up what the file kept from an earlier run, once.
   *
   * @returns When it is done.
   */
  const load = (): Promise<void> => {
    loading ??= (async () => {
      const saved = await file?.load().catch(() => null);

      if (saved === null || saved === undefined) {
        return;
      }

      kept = { shelves: saved.shelves, at: saved.at };

      for (const [id, lead] of Object.entries(saved.leads)) {
        leads.set(id, lead);
      }
    })();

    return loading;
  };

  /**
   * Reads the lead artist and the cover of every playlist not yet asked about, a few at a time.
   *
   * @param shelves - The rows.
   */
  const findLeads = async (shelves: readonly EditorsShelf[]): Promise<void> => {
    if (isFindingLeads) {
      return;
    }

    isFindingLeads = true;

    try {
      const waiting = shelves
        .flatMap((shelf) => shelf.playlists)
        .filter((playlist) => !leads.has(playlist.id) || !covered.has(playlist.id));

      /**
       * Reads the waiting playlists one after another until none are left.
       */
      const work = async (): Promise<void> => {
        for (let playlist = waiting.shift(); playlist !== undefined; playlist = waiting.shift()) {
          const [lead] = await Promise.all([
            leads.has(playlist.id)
              ? (leads.get(playlist.id) ?? null)
              : readLeadArtist(playlist).catch(() => null),
            covered.has(playlist.id) ? undefined : readCover(playlist).catch(() => undefined),
          ]);

          covered.add(playlist.id);

          if (!leads.has(playlist.id)) {
            leads.set(playlist.id, lead);
            await save();
          }
        }
      };

      await Promise.all(Array.from({ length: READ_AT_ONCE }, work));
    } finally {
      isFindingLeads = false;
    }
  };

  /**
   * The rows, each playlist with the lead artist found for it so far.
   *
   * @param shelves - The rows.
   * @returns The rows with their lead artists.
   */
  const withLeads = (shelves: readonly EditorsShelf[]): EditorsShelf[] =>
    shelves.map((shelf) => ({
      ...shelf,
      playlists: shelf.playlists.map((playlist) => ({
        ...playlist,
        leadArtist: leads.get(playlist.id) ?? playlist.leadArtist,
      })),
    }));

  /**
   * Asks the catalogues for their rows, Apple's first.
   *
   * @returns The rows.
   */
  const ask = async (): Promise<EditorsShelf[]> => {
    const apple = await readApple(await readCountry()).catch((): EditorsShelf[] => []);

    if (apple.length > 0) {
      return apple;
    }

    const deezer = await readDeezer().catch(() => null);

    return deezer === null ? [] : [deezer];
  };

  /**
   * Asks the catalogues for fresh rows, once however many ask, and keeps them where any came.
   *
   * @returns The rows.
   */
  const refresh = (): Promise<EditorsShelf[]> => {
    reading ??= ask()
      .then((shelves) => {
        if (shelves.length > 0) {
          onRead(shelves.length, shelves.flatMap((shelf) => shelf.playlists).length);
          kept = { shelves, at: now() };
          void save();
          void findLeads(shelves);
        }

        return shelves;
      })
      .finally(() => {
        reading = null;
      });

    return reading;
  };

  return {
    read: async () => {
      await load();

      if (kept === null) {
        return withLeads(await refresh());
      }

      if (now() - kept.at >= KEPT_MS) {
        void refresh();
      }

      void findLeads(kept.shelves);

      return withLeads(kept.shelves);
    },
    find: async (url) => {
      await load();

      return (
        withLeads(kept?.shelves ?? [])
          .flatMap((shelf) => shelf.playlists)
          .find((playlist) => playlist.url === url) ?? null
      );
    },
    learnLead: async (url, lead) => {
      await load();

      const playlist = kept?.shelves
        .flatMap((shelf) => shelf.playlists)
        .find((one) => one.url === url);

      if (playlist !== undefined && leads.get(playlist.id) !== lead) {
        leads.set(playlist.id, lead);
        await save();
      }
    },
    renew: async ({ onProgress = () => undefined, isCancelled = () => false } = {}) => {
      await load();

      const shelves = await ask();

      if (shelves.length === 0) {
        return { shelves: 0, playlists: 0, withLeads: 0 };
      }

      onRead(shelves.length, shelves.flatMap((shelf) => shelf.playlists).length);
      kept = { shelves, at: now() };
      covered.clear();

      const shown = new Set(shelves.flatMap((shelf) => shelf.playlists).map(({ id }) => id));

      for (const id of [...leads.keys()].filter((one) => !shown.has(one))) {
        leads.delete(id);
      }

      await save();

      const playlists = [
        ...new Map(
          shelves.flatMap((shelf) => shelf.playlists).map((playlist) => [playlist.id, playlist]),
        ).values(),
      ];
      const waiting = [...playlists];
      let done = 0;

      onProgress(0, playlists.length);

      /**
       * Reads the waiting playlists one after another until none are left or the work is stopped.
       */
      const work = async (): Promise<void> => {
        for (
          let playlist = waiting.shift();
          playlist !== undefined && !isCancelled();
          playlist = waiting.shift()
        ) {
          const [lead] = await Promise.all([
            readLeadArtist(playlist).catch(() => null),
            readCover(playlist).catch(() => undefined),
          ]);

          if (lead !== null || !leads.has(playlist.id)) {
            leads.set(playlist.id, lead);
          }

          covered.add(playlist.id);
          done += 1;
          onProgress(done, playlists.length);
        }
      };

      await Promise.all(Array.from({ length: READ_AT_ONCE }, work));
      await save();

      return {
        shelves: shelves.length,
        playlists: playlists.length,
        withLeads: playlists.filter((playlist) => (leads.get(playlist.id) ?? null) !== null).length,
      };
    },
    warm: async () => {
      await load();

      if (kept === null || now() - kept.at >= KEPT_MS) {
        await refresh();
      } else {
        await findLeads(kept.shelves);
      }
    },
  };
};

export type { EditorsShelves };

export { createEditorsShelves };
