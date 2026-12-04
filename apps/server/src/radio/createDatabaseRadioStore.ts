import { and, eq } from 'drizzle-orm';
import { upsert } from '@ValenceDatabase/upsert';
import { radioStation } from '#dialect/Schema';
import type { AnyValenceDatabase } from '#dialect/AnyValenceDatabase';
import type { RadioStore } from './RadioStore';

const TAG_JOINT = '\n';

/**
 * The radio stations each profile keeps — favourited, played or added by hand — in the database: a
 * row per profile and station, holding what is needed to play it and show it again without asking
 * the directory.
 *
 * @param db - The database to read and write.
 * @returns The store.
 */
const createDatabaseRadioStore = (db: AnyValenceDatabase): RadioStore => ({
  list: async (profileId) =>
    (await db.select().from(radioStation).where(eq(radioStation.profileId, profileId))).map(
      (row) => ({
        key: row.stationKey,
        name: row.name,
        streamUrl: row.streamUrl,
        logoUrl: row.logoUrl,
        country: row.country,
        tags: row.tags === '' ? [] : row.tags.split(TAG_JOINT),
        codec: null,
        bitrate: null,
        isFavourite: row.isFavourite,
        isOwn: row.isOwn,
        playedAt: row.playedAt?.toISOString() ?? null,
      }),
    ),

  keep: async (profileId, station, change) => {
    const now = new Date();
    const told = {
      ...(change.isFavourite === undefined ? {} : { isFavourite: change.isFavourite }),
      ...(change.isOwn === undefined ? {} : { isOwn: change.isOwn }),
      ...(change.isPlayed === true ? { playedAt: now } : {}),
    };

    await upsert(db, radioStation, {
      values: [
        {
          profileId,
          stationKey: station.key,
          name: station.name,
          streamUrl: station.streamUrl,
          logoUrl: station.logoUrl,
          country: station.country,
          tags: station.tags.join(TAG_JOINT),
          isFavourite: change.isFavourite ?? false,
          isOwn: change.isOwn ?? false,
          playedAt: change.isPlayed === true ? now : null,
          keptAt: now,
        },
      ],
      target: [radioStation.profileId, radioStation.stationKey],
      set: {
        name: station.name,
        streamUrl: station.streamUrl,
        logoUrl: station.logoUrl,
        country: station.country,
        tags: station.tags.join(TAG_JOINT),
        ...told,
      },
    });
  },

  forget: async (profileId, key) => {
    await db
      .delete(radioStation)
      .where(and(eq(radioStation.profileId, profileId), eq(radioStation.stationKey, key)));
  },
});

export { createDatabaseRadioStore };
