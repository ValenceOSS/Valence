import { addToGroup } from "@ValenceCore/functions/addToGroup";
import { bookHasSomethingStillThere } from "@ValenceServer/visibility/bookHasSomethingStillThere";
import { heldOnThisServer } from "@ValenceServer/visibility/heldOnThisServer";
import { artistHasSomethingStillThere } from "@ValenceServer/visibility/artistHasSomethingStillThere";
import { albumHasSomethingStillThere } from "@ValenceServer/visibility/albumHasSomethingStillThere";
import { isSeasonHeld } from "@ValenceServer/library/isSeasonHeld";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { hasSomethingStillThere } from "@ValenceServer/visibility/hasSomethingStillThere";
import { concatenated } from "@ValenceDatabase/concatenated";
import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import {
  book,
  library,
  linkedServer,
  mediaItem,
  musicAlbum,
  musicArtist,
  musicTrack,
  seasonSource,
  series,
} from "@ValenceServer/db/Schema";
import { qualityOfTracks } from "@ValenceServer/requests/catalogue/qualityOfTracks";
import { songKeyOf } from "@ValenceServer/requests/catalogue/songKeyOf";
import { z } from "zod";
import { nameKey } from "@ValenceServer/music/nameKey";
import { createDatabaseHeldTitles } from "@ValenceServer/requests/titles/createDatabaseHeldTitles";
import { createDatabaseTitleFiles } from "@ValenceServer/requests/titles/createDatabaseTitleFiles";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { CatalogueLookup, NamedBook } from "@ValenceServer/requests/catalogue/CatalogueLookup";

/**
 * Pairs rows up by their key, the first of each kept, where any were asked about at all.
 *
 * @param keys - What was asked about.
 * @param read - How the rows are read.
 * @returns Each key with the id found for it.
 */
const byKey = async (
  keys: readonly string[],
  read: (wanted: string[]) => Promise<{ key: string | null; id: string }[]>,
): Promise<ReadonlyMap<string, string>> => {
  if (keys.length === 0) {
    return new Map();
  }

  const found = new Map<string, string>();

  for (const row of await read([...new Set(keys)])) {
    if (row.key !== null && !found.has(row.key)) {
      found.set(row.key, row.id);
    }
  }

  return found;
};

const NarratorsSchema = z.array(z.string());

/**
 * The libraries, looked into for what a catalogue lists: films and series by their catalogue ids,
 * every episode file of a series with where it is, every title held for the admin Catalogue and
 * the files of each; artists by their MusicBrainz ids or names,
 * albums by their release groups or by their artist and title together, and books by their author
 * and title together or by the folder they are in.
 *
 * @param db - The database.
 * @returns The lookup.
 */
const createDatabaseCatalogueLookup = (db: AnyValenceDatabase): CatalogueLookup => ({
  films: (tmdbIds) =>
    byKey(tmdbIds, (wanted) =>
      db
        .select({ key: mediaItem.externalId, id: mediaItem.id })
        .from(mediaItem)
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .where(
          and(
            inArray(mediaItem.externalId, wanted),
            isNull(mediaItem.seriesId),
            isNull(mediaItem.parentId),
            heldOnThisServer(),
            isStillThere(),
          ),
        ),
    ),

  filmIn: async (libraryId, tmdbId) => {
    const [found] = await db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(
        and(
          eq(mediaItem.libraryId, libraryId),
          eq(mediaItem.externalId, tmdbId),
          isNull(mediaItem.seriesId),
          isNull(mediaItem.parentId),
          isStillThere(),
        ),
      )
      .limit(1);

    return found?.id ?? null;
  },

  series: (tmdbIds) =>
    byKey(tmdbIds, (wanted) =>
      db
        .select({ key: series.externalId, id: series.id })
        .from(series)
        .innerJoin(library, eq(library.id, series.libraryId))
        .where(
          and(inArray(series.externalId, wanted), heldOnThisServer(), hasSomethingStillThere(db)),
        ),
    ),

  episodesHeld: async (tmdbId) => {
    const rows = await db
      .select({
        season: mediaItem.seasonNumber,
        held: sql<number>`sum(case when ${mediaItem.episodeNumberEnd} > ${mediaItem.episodeNumber} then ${mediaItem.episodeNumberEnd} - ${mediaItem.episodeNumber} + 1 else 1 end)`.mapWith(
          Number,
        ),
      })
      .from(mediaItem)
      .innerJoin(series, eq(mediaItem.seriesId, series.id))
      .where(
        and(
          eq(series.externalId, tmdbId),
          isNotNull(mediaItem.episodeNumber),
          isNotNull(mediaItem.seasonNumber),
          isStillThere(),
        ),
      )
      .groupBy(mediaItem.seasonNumber);

    return new Map(rows.flatMap((row) => (row.season === null ? [] : [[row.season, row.held]])));
  },

  seriesFiles: async (tmdbId) => {
    const rows = await db
      .select({
        libraryId: series.libraryId,
        seriesId: series.id,
        seriesKey: series.key,
        path: mediaItem.path,
        season: mediaItem.seasonNumber,
        episode: mediaItem.episodeNumber,
        lastEpisode: mediaItem.episodeNumberEnd,
      })
      .from(mediaItem)
      .innerJoin(series, eq(mediaItem.seriesId, series.id))
      .innerJoin(library, eq(library.id, series.libraryId))
      .where(
        and(
          eq(series.externalId, tmdbId),
          heldOnThisServer(),
          isNull(mediaItem.extraKind),
          isStillThere(),
          isNotNull(mediaItem.seasonNumber),
          isNotNull(mediaItem.episodeNumber),
        ),
      );

    return rows.flatMap(({ season, episode, ...rest }) =>
      season === null || episode === null ? [] : [{ ...rest, season, episode }],
    );
  },

  matchedSeasons: async (tmdbId) => {
    const rows = await db
      .select({
        season: seasonSource.seasonNumber,
        title: seasonSource.title,
        year: seasonSource.year,
      })
      .from(seasonSource)
      .innerJoin(series, eq(series.id, seasonSource.seriesId))
      .innerJoin(library, eq(library.id, series.libraryId))
      .where(and(eq(series.externalId, tmdbId), heldOnThisServer(), isSeasonHeld(db)));

    return new Map(rows.map(({ season, ...show }) => [season, show]));
  },

  heldTitles: createDatabaseHeldTitles(db),

  titleFiles: createDatabaseTitleFiles(db),

  artists: (musicBrainzIds) =>
    byKey(musicBrainzIds, (wanted) =>
      db
        .select({ key: musicArtist.musicbrainzId, id: musicArtist.id })
        .from(musicArtist)
        .innerJoin(library, eq(library.id, musicArtist.libraryId))
        .where(
          and(
            inArray(musicArtist.musicbrainzId, wanted),
            heldOnThisServer(),
            artistHasSomethingStillThere(db),
          ),
        ),
    ),

  albums: (releaseGroupIds) =>
    byKey(releaseGroupIds, (wanted) =>
      db
        .select({ key: musicAlbum.releaseGroupMusicbrainzId, id: musicAlbum.id })
        .from(musicAlbum)
        .innerJoin(library, eq(library.id, musicAlbum.libraryId))
        .where(
          and(
            isNotNull(musicAlbum.releaseGroupMusicbrainzId),
            inArray(musicAlbum.releaseGroupMusicbrainzId, wanted),
            heldOnThisServer(),
            albumHasSomethingStillThere(db),
          ),
        ),
    ),

  albumQualities: async (releaseGroupIds) => {
    if (releaseGroupIds.length === 0) {
      return new Map();
    }

    const rows = await db
      .select({
        key: musicAlbum.releaseGroupMusicbrainzId,
        codec: musicTrack.codec,
        isLossless: musicTrack.isLossless,
        bitDepth: musicTrack.bitDepth,
      })
      .from(musicTrack)
      .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
      .innerJoin(library, eq(library.id, musicAlbum.libraryId))
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .where(
        and(
          inArray(musicAlbum.releaseGroupMusicbrainzId, [...releaseGroupIds]),
          heldOnThisServer(),
          isStillThere(),
        ),
      );
    const tracks = new Map<string, (typeof rows)[number][]>();

    for (const row of rows) {
      if (row.key !== null) {
        addToGroup(tracks, row.key, row);
      }
    }

    return new Map([...tracks].map(([key, held]) => [key, qualityOfTracks(held)]));
  },

  songs: async (wanted) => {
    if (wanted.length === 0) {
      return new Map();
    }

    const keys = new Set(wanted.map((song) => songKeyOf(song.releaseGroupId, song.title)));
    const pointedAt = new Set(
      wanted.flatMap((song) =>
        song.albumId === undefined || song.albumId === null
          ? []
          : [`${songKeyOf(song.releaseGroupId, song.title)}@${song.albumId}`],
      ),
    );
    const rows = await db
      .select({
        releaseGroupId: musicAlbum.releaseGroupMusicbrainzId,
        albumId: musicAlbum.id,
        title: mediaItem.title,
        codec: musicTrack.codec,
        isLossless: musicTrack.isLossless,
        bitDepth: musicTrack.bitDepth,
      })
      .from(musicTrack)
      .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
      .innerJoin(library, eq(library.id, musicAlbum.libraryId))
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .where(
        and(
          inArray(musicAlbum.releaseGroupMusicbrainzId, [
            ...new Set(wanted.map((song) => song.releaseGroupId)),
          ]),
          heldOnThisServer(),
          isStillThere(),
        ),
      );
    const found = new Map<string, (typeof rows)[number][]>();

    for (const row of rows) {
      const key = row.releaseGroupId === null ? null : songKeyOf(row.releaseGroupId, row.title);

      if (key !== null && keys.has(key)) {
        addToGroup(found, key, row);
      }
    }

    return new Map(
      [...found].flatMap(([key, copies]) => {
        const [best] = copies.toSorted(
          (left, right) =>
            Number(pointedAt.has(`${key}@${right.albumId}`)) -
              Number(pointedAt.has(`${key}@${left.albumId}`)) ||
            Number(right.isLossless) - Number(left.isLossless) ||
            (right.bitDepth ?? 0) - (left.bitDepth ?? 0) ||
            left.albumId.localeCompare(right.albumId),
        );

        return best === undefined
          ? []
          : [[key, { albumId: best.albumId, quality: qualityOfTracks([best]) }] as const];
      }),
    );
  },

  seriesNarrators: async (series) => {
    const rows = await db
      .select({ narrators: book.narrators })
      .from(book)
      .innerJoin(library, eq(library.id, book.libraryId))
      .where(
        and(
          eq(book.layout, "audio"),
          sql`lower(${book.seriesName}) = ${series.toLowerCase()}`,
          heldOnThisServer(),
          bookHasSomethingStillThere(db),
        ),
      );

    return [
      ...new Set(rows.flatMap((row) => NarratorsSchema.catch([]).parse(row.narrators ?? []))),
    ];
  },

  artistsNamed: (nameKeys) =>
    byKey(nameKeys, (wanted) =>
      db
        .select({ key: musicArtist.nameKey, id: musicArtist.id })
        .from(musicArtist)
        .innerJoin(library, eq(library.id, musicArtist.libraryId))
        .where(
          and(
            inArray(musicArtist.nameKey, wanted),
            heldOnThisServer(),
            artistHasSomethingStillThere(db),
          ),
        ),
    ),

  albumsNamed: (titleKeys) =>
    byKey(titleKeys, (wanted) =>
      db
        .select({
          key: concatenated(musicArtist.nameKey, "/", musicAlbum.titleKey),
          id: musicAlbum.id,
        })
        .from(musicAlbum)
        .innerJoin(musicArtist, eq(musicArtist.id, musicAlbum.artistId))
        .innerJoin(library, eq(library.id, musicAlbum.libraryId))
        .where(
          and(
            inArray(concatenated(musicArtist.nameKey, "/", musicAlbum.titleKey), wanted),
            heldOnThisServer(),
            albumHasSomethingStillThere(db),
          ),
        ),
    ),

  elsewhere: async (tmdbIds) => {
    if (tmdbIds.length === 0) {
      return new Map();
    }

    const wanted = [...new Set(tmdbIds)];
    const [films, programmes] = await Promise.all([
      db
        .select({ key: mediaItem.externalId, id: mediaItem.id, server: linkedServer.name })
        .from(mediaItem)
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .innerJoin(linkedServer, eq(linkedServer.id, library.linkedServerId))
        .where(
          and(
            inArray(mediaItem.externalId, wanted),
            isNull(mediaItem.seriesId),
            isNull(mediaItem.parentId),
            eq(linkedServer.state, "linked"),
            isStillThere(),
          ),
        ),
      db
        .select({ key: series.externalId, id: series.id, server: linkedServer.name })
        .from(series)
        .innerJoin(library, eq(library.id, series.libraryId))
        .innerJoin(linkedServer, eq(linkedServer.id, library.linkedServerId))
        .where(
          and(
            inArray(series.externalId, wanted),
            eq(linkedServer.state, "linked"),
            hasSomethingStillThere(db),
          ),
        ),
    ]);
    const found = new Map<string, { mediaId: string; fromServer: string }>();

    for (const row of [...films, ...programmes]) {
      if (row.key !== null && !found.has(row.key)) {
        found.set(row.key, { mediaId: row.id, fromServer: row.server });
      }
    }

    return found;
  },

  booksNamed: async (wanted: readonly NamedBook[]) => {
    if (wanted.length === 0) {
      return new Map();
    }

    const held = await db
      .select({ id: book.id, title: book.title, authors: book.authors })
      .from(book)
      .innerJoin(library, eq(library.id, book.libraryId))
      .where(
        and(
          inArray(sql`lower(${book.title})`, [
            ...new Set(wanted.map((one) => one.title.toLowerCase())),
          ]),
          heldOnThisServer(),
          bookHasSomethingStillThere(db),
        ),
      );

    const keys = new Set(wanted.map((one) => one.key));
    const found = new Map<string, string>();

    for (const row of held) {
      const authors = Array.isArray(row.authors) ? row.authors : [];

      for (const author of authors) {
        const key = `${nameKey(typeof author === "string" ? author : "")}/${nameKey(row.title)}`;

        if (keys.has(key) && !found.has(key)) {
          found.set(key, row.id);
        }
      }
    }

    return found;
  },

  booksAt: (folders) =>
    byKey(folders, (wanted) =>
      db
        .select({ key: book.path, id: book.id })
        .from(book)
        .innerJoin(library, eq(library.id, book.libraryId))
        .where(and(inArray(book.path, wanted), heldOnThisServer(), bookHasSomethingStillThere(db))),
    ),
});

export { createDatabaseCatalogueLookup };
