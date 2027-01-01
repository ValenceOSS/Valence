import { and, eq, inArray, or } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { radioIcon, radioStation } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { RadioIcon, RadioStore } from "@ValenceServer/radio/RadioStore";

const TAG_JOINT = "\n";

const EVERYONE = "*";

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
        defaultLogoUrl: null,
        iconScope: null,
        country: row.country,
        tags: row.tags === "" ? [] : row.tags.split(TAG_JOINT),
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

  iconsFor: async (profileId, keys) => {
    const icons = new Map<string, RadioIcon>();

    if (keys.length === 0) {
      return icons;
    }

    const rows = await db
      .select()
      .from(radioIcon)
      .where(
        and(
          inArray(radioIcon.stationKey, [...keys]),
          or(eq(radioIcon.ownerId, profileId), eq(radioIcon.ownerId, EVERYONE)),
        ),
      );

    for (const row of rows.toSorted(
      (one, other) => Number(one.ownerId !== EVERYONE) - Number(other.ownerId !== EVERYONE),
    )) {
      icons.set(row.stationKey, {
        scope: row.ownerId === EVERYONE ? "everyone" : "mine",
        url: row.url,
        pictureName: row.pictureName,
      });
    }

    return icons;
  },

  setIcon: async (ownerId, key, icon) => {
    const owner = ownerId ?? EVERYONE;
    const [was] = await db
      .select({ pictureName: radioIcon.pictureName })
      .from(radioIcon)
      .where(and(eq(radioIcon.stationKey, key), eq(radioIcon.ownerId, owner)))
      .limit(1);
    const now = new Date();
    const told =
      "url" in icon
        ? { url: icon.url, pictureName: null }
        : { url: null, pictureName: icon.pictureName };

    await upsert(db, radioIcon, {
      values: [{ stationKey: key, ownerId: owner, ...told, setAt: now }],
      target: [radioIcon.stationKey, radioIcon.ownerId],
      set: { ...told, setAt: now },
    });

    return was?.pictureName ?? null;
  },

  dropIcon: async (ownerId, key) => {
    const owner = ownerId ?? EVERYONE;
    const [was] = await db
      .select({ pictureName: radioIcon.pictureName })
      .from(radioIcon)
      .where(and(eq(radioIcon.stationKey, key), eq(radioIcon.ownerId, owner)))
      .limit(1);

    await db
      .delete(radioIcon)
      .where(and(eq(radioIcon.stationKey, key), eq(radioIcon.ownerId, owner)));

    return was?.pictureName ?? null;
  },
});

export { createDatabaseRadioStore };
