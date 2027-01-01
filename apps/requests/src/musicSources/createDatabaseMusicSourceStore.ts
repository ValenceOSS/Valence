import { upsert } from "@ValenceDatabase/upsert";
import {
  MUSIC_SOURCES_DEFAULTS,
  MusicSourceOrderSchema,
} from "@ValenceContracts/schemas/MusicSources";
import { musicSources } from "@ValenceRequests/db/Schema";
import type { MusicSources } from "@ValenceContracts/schemas/MusicSources";
import type { RequestsDatabase } from "@ValenceRequests/db/RequestsDatabase";

type MusicSourceStore = {
  read: () => Promise<MusicSources>;
  write: (sources: MusicSources) => Promise<MusicSources>;
};

const THE_ROW = 1;

/**
 * The order the kinds of source are searched in for music: one row, read as the defaults until
 * somebody has changed it — a song from Soulseek first, then torrents, then usenet, and an album
 * from every source at once. An order that no longer reads, as one written before a kind was
 * added would not, is read as the default.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabaseMusicSourceStore = (db: RequestsDatabase): MusicSourceStore => ({
  read: async () => {
    const [row] = await db.select().from(musicSources);
    const songs = MusicSourceOrderSchema.safeParse(row?.songs);
    const albums = MusicSourceOrderSchema.safeParse(row?.albums);

    return {
      songs: songs.success ? songs.data : MUSIC_SOURCES_DEFAULTS.songs,
      albums: albums.success ? albums.data : null,
    };
  },

  write: async (sources) => {
    await upsert(db, musicSources, {
      values: [{ id: THE_ROW, songs: sources.songs, albums: sources.albums }],
      target: musicSources.id,
      set: { songs: sources.songs, albums: sources.albums, updatedAt: new Date() },
    });

    return sources;
  },
});

export type { MusicSourceStore };

export { createDatabaseMusicSourceStore };
