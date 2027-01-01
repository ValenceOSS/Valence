import { eq } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { musicPreference } from "@ValenceServer/db/Schema";
import {
  CountryCodeSchema,
  MusicHeroSchema,
  MusicHomeSectionSchema,
} from "@ValenceContracts/schemas/MusicPreferences";
import type { MusicHomeSection } from "@ValenceContracts/schemas/MusicPreferences";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { MusicPreferenceStore } from "@ValenceServer/music/preferences/MusicPreferenceStore";

/**
 * The sections of a stored list that are still sections of the music home, so one a later version
 * stops drawing is let go rather than failing the whole read.
 *
 * @param stored - What was stored, if anything.
 * @returns The sections still known.
 */
const sectionsOf = (stored: readonly string[] | null): MusicHomeSection[] =>
  (stored ?? []).flatMap((one) => {
    const read = MusicHomeSectionSchema.safeParse(one);

    return read.success ? [read.data] : [];
  });

/**
 * What each profile chose for its music, kept in the database: its country, the order of the music
 * home's sections and which are hidden, what the home leads with, and the artists and genres it
 * never wants suggested. A profile that chose nothing
 * reads as having chosen nothing, and its country falls back to the server's.
 *
 * @param db - The database.
 * @param serverCountry - The country the server is in, as its administrator set it.
 * @returns The store.
 */
const createDatabaseMusicPreferences = (
  db: AnyValenceDatabase,
  serverCountry: () => Promise<string | null>,
): MusicPreferenceStore => {
  const read: MusicPreferenceStore["read"] = async (profileId) => {
    const [row] = await db
      .select()
      .from(musicPreference)
      .where(eq(musicPreference.profileId, profileId))
      .limit(1);
    const country = CountryCodeSchema.safeParse(row?.country);
    const fallback = CountryCodeSchema.safeParse((await serverCountry())?.toUpperCase());
    const hero = MusicHeroSchema.safeParse(row?.hero);

    return {
      country: country.success ? country.data : null,
      homeCountry: country.success ? country.data : fallback.success ? fallback.data : null,
      order: sectionsOf(row?.homeOrder ?? null),
      hidden: sectionsOf(row?.homeHidden ?? null),
      hero: hero.success ? hero.data : null,
      heroLeavesOutRequests: row?.heroLeavesOutRequests ?? true,
      blockedArtists: row?.blockedArtists ?? [],
      blockedGenres: row?.blockedGenres ?? [],
    };
  };

  return {
    read,

    change: async (profileId, change) => {
      const set = {
        ...(change.country === undefined ? {} : { country: change.country }),
        ...(change.order === undefined ? {} : { homeOrder: [...change.order] }),
        ...(change.hidden === undefined ? {} : { homeHidden: [...change.hidden] }),
        ...(change.hero === undefined ? {} : { hero: change.hero }),
        ...(change.heroLeavesOutRequests === undefined
          ? {}
          : { heroLeavesOutRequests: change.heroLeavesOutRequests }),
        ...(change.blockedArtists === undefined
          ? {}
          : { blockedArtists: [...new Set(change.blockedArtists)] }),
        ...(change.blockedGenres === undefined
          ? {}
          : { blockedGenres: [...new Set(change.blockedGenres)] }),
        updatedAt: new Date(),
      };

      await upsert(db, musicPreference, {
        values: [{ profileId, ...set }],
        target: musicPreference.profileId,
        set,
      });

      return read(profileId);
    },
  };
};

export { createDatabaseMusicPreferences };
