import { namedExactly } from "@ValenceServer/library/namedExactly";
import { answersSearch } from "@ValenceServer/library/answersSearch";
import { addToGroup } from "@ValenceCore/functions/addToGroup";
import { IN_ALBUM_ORDER } from "@ValenceServer/music/IN_ALBUM_ORDER";
import { NamesSchema } from "@ValenceServer/music/NamesSchema";
import { nameKey } from "@ValenceServer/music/nameKey";
import { VARIOUS_ARTISTS } from "@ValenceServer/music/isVariousArtists";
import { takeTurns } from "@ValenceServer/monitor/takeTurns";
import { albumHasSomethingStillThere } from "@ValenceServer/visibility/albumHasSomethingStillThere";
import { artistHasSomethingStillThere } from "@ValenceServer/visibility/artistHasSomethingStillThere";
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  inArray,
  isNotNull,
  lte,
  ne,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import type { Column, SQL } from "drizzle-orm";
import {
  favourite,
  favouriteArtist,
  library,
  mediaItem,
  musicAlbum,
  musicArtist,
  musicPlay,
  musicTrack,
  musicTrackArtist,
  rating,
} from "@ValenceServer/db/Schema";
import { countAffected } from "@ValenceDatabase/countAffected";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { jsonTextElements } from "@ValenceDatabase/jsonTextElements";
import { nullsLast } from "@ValenceDatabase/nullsLast";
import { random } from "@ValenceDatabase/random";
import { truth } from "@ValenceDatabase/truth";
import { librariesVisibleToViewer } from "@ValenceServer/visibility/librariesVisibleToViewer";
import { trackVisibleTo } from "@ValenceServer/music/trackVisibleTo";
import { isByAFollowedArtist } from "@ValenceServer/music/isByAFollowedArtist";
import { isLikedBy } from "@ValenceServer/music/isLikedBy";
import { visibleToViewer } from "@ValenceServer/visibility/visibleToViewer";
import { hasRealWords } from "@ValenceServer/music/hasRealWords";
import { parseLyrics } from "@ValenceServer/music/parseLyrics";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { MusicAlbum, MusicArtist, MusicTrack } from "@ValenceContracts/schemas/Music";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { MusicSongsQuery } from "@ValenceContracts/schemas/MusicSongs";
import type { AlbumOrder, GenreCount, MusicService } from "@ValenceServer/music/MusicService";
import { loudnessOfRow } from "@ValenceServer/music/loudnessOfRow";
import type { LoudnessColumns } from "@ValenceServer/music/loudnessOfRow";

const SEARCH_LIMIT = 20;

const POPULAR_LIMIT = 10;

const LIKED_LIMIT = 2000;

const PERSONAL_ORDERS: ReadonlySet<AlbumOrder> = new Set(["played", "mostPlayed", "rated"]);

/**
 * The profile a viewer is acting as, where they are acting as one.
 *
 * @param viewer - Who is asking.
 * @returns Their profile, or nothing.
 */
const profileOf = (viewer: Viewer): string | null =>
  viewer.kind === "account" ? viewer.profileId : null;

/**
 * Artists, albums and tracks as a viewer is allowed to see them.
 *
 * Everything here reads through the same visibility the rest of the library does: a blocked library,
 * a hidden item or a hidden library leaves its music out as surely as it leaves out a film, and an
 * album or an artist appears only while something of theirs is still there to be seen.
 *
 * @param db - The database.
 * @returns The service the music routes read through.
 */
const createDatabaseMusicService = (db: AnyValenceDatabase): MusicService => {
  const trackVisible = (viewer: Viewer): SQL | undefined => trackVisibleTo(db, viewer);

  const albumHasVisibleTrack = (viewer: Viewer): SQL =>
    exists(
      db
        .select({ one: sql`1` })
        .from(musicTrack)
        .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
        .where(and(eq(musicTrack.albumId, musicAlbum.id), visibleToViewer(db, viewer))),
    );

  const trackColumns = {
    id: mediaItem.id,
    libraryId: mediaItem.libraryId,
    title: mediaItem.title,
    durationSeconds: mediaItem.durationSeconds,
    bitrateKbps: mediaItem.bitrateKbps,
    discNumber: musicTrack.discNumber,
    trackNumber: musicTrack.trackNumber,
    codec: musicTrack.codec,
    isLossless: musicTrack.isLossless,
    isExplicit: musicTrack.isExplicit,
    bitDepth: musicTrack.bitDepth,
    sampleRate: musicTrack.sampleRate,
    hasLyrics: truth(sql`${musicTrack.lyrics} is not null`),
    videoKey: musicTrack.videoKey,
    trackGainDb: musicTrack.trackGainDb,
    trackPeak: musicTrack.trackPeak,
    albumGainDb: musicTrack.albumGainDb,
    albumPeak: musicTrack.albumPeak,
    albumId: musicAlbum.id,
    albumTitle: musicAlbum.title,
    albumHasArtwork: truth(sql`${musicAlbum.artworkPath} is not null`),
    albumReleaseGroupId: musicAlbum.releaseGroupMusicbrainzId,
  };

  type TrackRow = LoudnessColumns & {
    id: string;
    libraryId: string;
    title: string;
    durationSeconds: number;
    bitrateKbps: number | null;
    discNumber: number | null;
    trackNumber: number | null;
    codec: string;
    isLossless: boolean;
    isExplicit: boolean;
    bitDepth: number | null;
    sampleRate: number | null;
    hasLyrics: boolean;
    videoKey: string | null;
    albumId: string;
    albumTitle: string;
    albumHasArtwork: boolean;
    albumReleaseGroupId: string | null;
  };

  const dressTracks = async (viewer: Viewer, rows: TrackRow[]): Promise<MusicTrack[]> => {
    if (rows.length === 0) {
      return [];
    }

    const ids = rows.map((row) => row.id);
    const profileId = profileOf(viewer);

    const credits = await db
      .select({
        mediaItemId: musicTrackArtist.mediaItemId,
        id: musicArtist.id,
        name: musicArtist.name,
        pictureUrl: musicArtist.pictureUrl,
      })
      .from(musicTrackArtist)
      .innerJoin(musicArtist, eq(musicArtist.id, musicTrackArtist.artistId))
      .where(inArray(musicTrackArtist.mediaItemId, ids))
      .orderBy(asc(musicTrackArtist.position));

    const kept =
      profileId === null
        ? []
        : await db
            .select({ mediaItemId: favourite.mediaItemId })
            .from(favourite)
            .where(and(eq(favourite.profileId, profileId), inArray(favourite.mediaItemId, ids)));

    const liked = new Set(kept.map((row) => row.mediaItemId));
    const creditedTo = new Map<string, { id: string; name: string; pictureUrl: string | null }[]>();

    for (const credit of credits) {
      addToGroup(creditedTo, credit.mediaItemId, {
        id: credit.id,
        name: credit.name,
        pictureUrl: credit.pictureUrl,
      });
    }

    return rows.map((row) => ({
      id: row.id,
      libraryId: row.libraryId,
      title: row.title,
      artists: creditedTo.get(row.id) ?? [],
      album: {
        id: row.albumId,
        title: row.albumTitle,
        hasArtwork: row.albumHasArtwork,
        releaseGroupId: row.albumReleaseGroupId,
      },
      discNumber: row.discNumber,
      trackNumber: row.trackNumber,
      durationSeconds: row.durationSeconds,
      codec: row.codec,
      isLossless: row.isLossless,
      isExplicit: row.isExplicit,
      bitDepth: row.bitDepth,
      sampleRate: row.sampleRate,
      bitrateKbps: row.bitrateKbps,
      hasLyrics: row.hasLyrics,
      videoKey: row.videoKey,
      isFavourite: liked.has(row.id),
      loudness: loudnessOfRow(row),
    }));
  };

  const tracksWhere = async (
    viewer: Viewer,
    condition: SQL | undefined,
    order: SQL[],
    limit: number,
    offset = 0,
  ): Promise<MusicTrack[]> => {
    const rows = await db
      .select(trackColumns)
      .from(musicTrack)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
      .innerJoin(library, eq(library.id, mediaItem.libraryId))
      .where(and(condition, trackVisible(viewer)))
      .orderBy(...order)
      .limit(limit)
      .offset(offset);

    return dressTracks(viewer, rows);
  };

  const inAlbumOrder = IN_ALBUM_ORDER;

  const albumColumns = {
    id: musicAlbum.id,
    libraryId: musicAlbum.libraryId,
    title: musicAlbum.title,
    year: musicAlbum.year,
    genres: musicAlbum.genres,
    isCompilation: musicAlbum.isCompilation,
    hasArtwork: truth(sql`${musicAlbum.artworkPath} is not null`),
    addedAt: musicAlbum.addedAt,
    artistId: musicArtist.id,
    artistName: musicArtist.name,
    artistPictureUrl: musicArtist.pictureUrl,
    trackCount:
      sql<number>`(select count(*) from ${musicTrack} join ${mediaItem} on ${mediaItem.id} = ${musicTrack.mediaItemId} where ${musicTrack.albumId} = ${musicAlbum.id} and ${mediaItem.missingSince} is null and ${mediaItem.excludedAt} is null)`.mapWith(
        Number,
      ),
    durationSeconds:
      sql<number>`(select coalesce(sum(${mediaItem.durationSeconds}), 0) from ${musicTrack} join ${mediaItem} on ${mediaItem.id} = ${musicTrack.mediaItemId} where ${musicTrack.albumId} = ${musicAlbum.id} and ${mediaItem.missingSince} is null and ${mediaItem.excludedAt} is null)`.mapWith(
        Number,
      ),
    sizeBytes:
      sql<number>`(select coalesce(sum(${mediaItem.sizeBytes}), 0) from ${musicTrack} join ${mediaItem} on ${mediaItem.id} = ${musicTrack.mediaItemId} where ${musicTrack.albumId} = ${musicAlbum.id} and ${mediaItem.missingSince} is null and ${mediaItem.excludedAt} is null)`.mapWith(
        Number,
      ),
    isExplicit: truth(
      sql`exists (select 1 from ${musicTrack} join ${mediaItem} on ${mediaItem.id} = ${musicTrack.mediaItemId} where ${musicTrack.albumId} = ${musicAlbum.id} and ${musicTrack.isExplicit} and ${mediaItem.missingSince} is null and ${mediaItem.excludedAt} is null)`,
    ),
  };

  const albumsWhere = async (
    viewer: Viewer,
    condition: SQL | undefined,
    order: SQL[],
    limit: number,
    offset = 0,
  ): Promise<MusicAlbum[]> => {
    const rows = await db
      .select(albumColumns)
      .from(musicAlbum)
      .innerJoin(musicArtist, eq(musicArtist.id, musicAlbum.artistId))
      .innerJoin(library, eq(library.id, musicAlbum.libraryId))
      .where(
        and(
          condition,
          librariesVisibleToViewer(db, viewer),
          eq(library.kind, "music"),
          albumHasVisibleTrack(viewer),
        ),
      )
      .orderBy(...order)
      .limit(limit)
      .offset(offset);

    return rows.map((row) => ({
      id: row.id,
      libraryId: row.libraryId,
      title: row.title,
      artist: { id: row.artistId, name: row.artistName, pictureUrl: row.artistPictureUrl },
      year: row.year,
      genres: NamesSchema.parse(row.genres),
      hasArtwork: row.hasArtwork,
      isCompilation: row.isCompilation,
      trackCount: row.trackCount,
      durationSeconds: row.durationSeconds,
      sizeBytes: row.sizeBytes,
      isExplicit: row.isExplicit,
      addedAt: row.addedAt.toISOString(),
    }));
  };

  const artistsWhere = async (
    viewer: Viewer,
    condition: SQL | undefined,
    order: SQL[],
    limit: number,
    offset = 0,
  ): Promise<MusicArtist[]> => {
    const profileId = profileOf(viewer);

    const rows = await db
      .select({
        id: musicArtist.id,
        libraryId: musicArtist.libraryId,
        name: musicArtist.name,
        hasImage: truth(sql`${musicArtist.imagePath} is not null`),
        albumCount:
          sql<number>`(select count(*) from ${musicAlbum} where ${musicAlbum.artistId} = ${musicArtist.id} and exists (select 1 from ${musicTrack} join ${mediaItem} on ${mediaItem.id} = ${musicTrack.mediaItemId} where ${musicTrack.albumId} = ${musicAlbum.id} and ${mediaItem.missingSince} is null and ${mediaItem.excludedAt} is null))`.mapWith(
            Number,
          ),
        trackCount:
          sql<number>`(select count(*) from ${musicTrackArtist} join ${mediaItem} on ${mediaItem.id} = ${musicTrackArtist.mediaItemId} where ${musicTrackArtist.artistId} = ${musicArtist.id} and ${mediaItem.missingSince} is null and ${mediaItem.excludedAt} is null)`.mapWith(
            Number,
          ),
        imageAlbumId: sql<
          string | null
        >`(select ${musicAlbum.id} from ${musicAlbum} where ${musicAlbum.artistId} = ${musicArtist.id} and ${musicAlbum.artworkPath} is not null order by ${nullsLast(musicAlbum.year, "desc")} limit 1)`,
        isFavourite:
          profileId === null
            ? truth(sql`false`)
            : truth(
                sql`exists (select 1 from ${favouriteArtist} where ${favouriteArtist.artistId} = ${musicArtist.id} and ${favouriteArtist.profileId} = ${profileId})`,
              ),
      })
      .from(musicArtist)
      .innerJoin(library, eq(library.id, musicArtist.libraryId))
      .where(
        and(
          condition,
          librariesVisibleToViewer(db, viewer),
          eq(library.kind, "music"),
          artistHasSomethingStillThere(db),
        ),
      )
      .orderBy(...order)
      .limit(limit)
      .offset(offset);

    return rows;
  };

  const visibleTrackFile = async (viewer: Viewer, trackId: string) => {
    const [row] = await db
      .select({
        path: mediaItem.path,
        container: mediaItem.container,
        bitrateKbps: mediaItem.bitrateKbps,
        codec: musicTrack.codec,
        isLossless: musicTrack.isLossless,
        lyrics: musicTrack.lyrics,
      })
      .from(musicTrack)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .innerJoin(library, eq(library.id, mediaItem.libraryId))
      .where(and(eq(musicTrack.mediaItemId, trackId), trackVisible(viewer)))
      .limit(1);

    return row ?? null;
  };

  const countGenres = async (viewer: Viewer): Promise<GenreCount[]> => {
    const genre = jsonTextElements(musicAlbum.genres, "genre");
    const [shelved, seen] = await Promise.all([
      db
        .select({ name: genre.value, albumId: sql<string>`${musicAlbum.id}` })
        .from(sql`${musicAlbum}, ${genre.rows}`),
      db
        .select({ albumId: musicTrack.albumId, songs: count() })
        .from(musicTrack)
        .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .where(trackVisible(viewer))
        .groupBy(musicTrack.albumId),
    ]);
    const songsOn = new Map(seen.map((row) => [row.albumId, row.songs]));
    const counted = new Map<string, GenreCount>();

    for (const { name, albumId } of shelved) {
      const songs = songsOn.get(albumId) ?? 0;

      if (songs > 0) {
        const soFar = counted.get(name) ?? { name, albums: 0, songs: 0 };

        counted.set(name, { name, albums: soFar.albums + 1, songs: soFar.songs + songs });
      }
    }

    return [...counted.values()].toSorted((one, other) => one.name.localeCompare(other.name));
  };

  const isAnAct = ne(musicArtist.nameKey, nameKey(VARIOUS_ARTISTS));

  return {
    listAlbums: async (viewer, options = {}) => {
      const order = options.order ?? "recent";
      const profileId = profileOf(viewer);

      if (profileId === null && PERSONAL_ORDERS.has(order)) {
        return [];
      }

      const ofThisAlbum = sql`${musicTrack.albumId} = ${musicAlbum.id} and ${musicPlay.profileId} = ${profileId}`;
      const lastPlayed = sql`(select max(${musicPlay.playedAt}) from ${musicPlay} inner join ${musicTrack} on ${musicTrack.mediaItemId} = ${musicPlay.trackId} where ${ofThisAlbum})`;
      const timesPlayed = sql`(select count(*) from ${musicPlay} inner join ${musicTrack} on ${musicTrack.mediaItemId} = ${musicPlay.trackId} where ${ofThisAlbum})`;
      const averageStars = sql`(select avg(${rating.stars}) from ${rating} inner join ${musicTrack} on ${musicTrack.mediaItemId} = ${rating.mediaItemId} where ${musicTrack.albumId} = ${musicAlbum.id} and ${rating.profileId} = ${profileId})`;
      const genre = jsonTextElements(musicAlbum.genres, "genre");
      const { years } = options;
      const isRising = years === undefined || years.from <= years.to;
      const yearOrder = isRising
        ? asc(sql`coalesce(${musicAlbum.year}, 0)`)
        : desc(sql`coalesce(${musicAlbum.year}, 0)`);
      const byName = [asc(musicAlbum.titleKey), asc(musicAlbum.id)];
      const orders: Record<AlbumOrder, { where?: SQL; by: SQL[] }> = {
        recent: { by: [desc(musicAlbum.addedAt), ...byName] },
        title: { by: byName },
        artist: { by: [asc(musicArtist.sortName), ...byName] },
        year: {
          by: [
            years === undefined ? desc(sql`coalesce(${musicAlbum.year}, 0)`) : yearOrder,
            ...byName,
          ],
        },
        played: { where: isNotNull(lastPlayed), by: [desc(lastPlayed), asc(musicAlbum.id)] },
        mostPlayed: { where: sql`${timesPlayed} > 0`, by: [desc(timesPlayed), ...byName] },
        rated: { where: isNotNull(averageStars), by: [desc(averageStars), ...byName] },
      };
      const chosen = orders[order];

      return albumsWhere(
        viewer,
        and(
          chosen.where,
          options.ids === undefined
            ? undefined
            : options.ids.length === 0
              ? sql`false`
              : inArray(musicAlbum.id, [...options.ids]),
          options.onlyCompilations === true ? eq(musicAlbum.isCompilation, true) : undefined,
          options.genre === undefined
            ? undefined
            : sql`(select count(*) from ${genre.rows} where ${genre.value} = ${options.genre}) > 0`,
          years === undefined
            ? undefined
            : and(
                gte(musicAlbum.year, Math.min(years.from, years.to)),
                lte(musicAlbum.year, Math.max(years.from, years.to)),
              ),
        ),
        chosen.by,
        options.limit ?? 200,
        options.offset ?? 0,
      );
    },

    listArtists: (viewer, options = {}) => {
      const profileId = profileOf(viewer);

      return artistsWhere(
        viewer,
        and(
          isAnAct,
          options.ids === undefined
            ? undefined
            : options.ids.length === 0
              ? sql`false`
              : inArray(musicArtist.id, [...options.ids]),
          options.onlyFavourites === true
            ? profileId === null
              ? sql`false`
              : exists(
                  db
                    .select({ one: sql`1` })
                    .from(favouriteArtist)
                    .where(
                      and(
                        eq(favouriteArtist.artistId, musicArtist.id),
                        eq(favouriteArtist.profileId, profileId),
                      ),
                    ),
                )
            : exists(
                db
                  .select({ one: sql`1` })
                  .from(musicAlbum)
                  .where(
                    and(eq(musicAlbum.artistId, musicArtist.id), albumHasSomethingStillThere(db)),
                  ),
              ),
        ),
        options.order === "recent"
          ? [
              nullsLast(
                sql`(select max(${musicAlbum.addedAt}) from ${musicAlbum} where ${musicAlbum.artistId} = ${musicArtist.id} and ${albumHasSomethingStillThere(db)})`,
                "desc",
              ),
              asc(musicArtist.sortName),
              asc(musicArtist.id),
            ]
          : [asc(musicArtist.sortName), asc(musicArtist.id)],
        options.limit ?? 500,
        options.offset ?? 0,
      );
    },

    readAlbum: async (viewer, albumId) => {
      const [album] = await albumsWhere(viewer, eq(musicAlbum.id, albumId), [], 1);

      if (album === undefined) {
        return null;
      }

      return {
        album,
        tracks: await tracksWhere(viewer, eq(musicTrack.albumId, albumId), inAlbumOrder, 500),
      };
    },

    readArtistLinks: async (viewer, artistId) => {
      const [artist] = await db
        .select({ name: musicArtist.name, musicBrainzId: musicArtist.musicbrainzId })
        .from(musicArtist)
        .where(eq(musicArtist.id, artistId))
        .limit(1);

      if (artist === undefined) {
        return null;
      }

      const albums = await db
        .select({
          id: musicAlbum.id,
          title: musicAlbum.title,
          releaseGroupId: musicAlbum.releaseGroupMusicbrainzId,
        })
        .from(musicAlbum)
        .innerJoin(library, eq(library.id, musicAlbum.libraryId))
        .where(
          and(
            or(
              eq(musicAlbum.artistId, artistId),
              exists(
                db
                  .select({ one: sql`1` })
                  .from(musicTrack)
                  .innerJoin(
                    musicTrackArtist,
                    eq(musicTrackArtist.mediaItemId, musicTrack.mediaItemId),
                  )
                  .where(
                    and(
                      eq(musicTrack.albumId, musicAlbum.id),
                      eq(musicTrackArtist.artistId, artistId),
                    ),
                  ),
              ),
            ),
            librariesVisibleToViewer(db, viewer),
            eq(library.kind, "music"),
            albumHasVisibleTrack(viewer),
          ),
        );

      return albums.length === 0 ? null : { ...artist, albums };
    },

    readArtist: async (viewer, artistId) => {
      const [artist] = await artistsWhere(viewer, eq(musicArtist.id, artistId), [], 1);

      if (artist === undefined) {
        return null;
      }

      const credited = exists(
        db
          .select({ one: sql`1` })
          .from(musicTrackArtist)
          .where(
            and(
              eq(musicTrackArtist.mediaItemId, musicTrack.mediaItemId),
              eq(musicTrackArtist.artistId, artistId),
            ),
          ),
      );

      const [albums, appearsOn, popular] = await Promise.all([
        albumsWhere(
          viewer,
          eq(musicAlbum.artistId, artistId),
          [desc(sql`coalesce(${musicAlbum.year}, 0)`), asc(musicAlbum.titleKey)],
          200,
        ),
        albumsWhere(
          viewer,
          and(
            ne(musicAlbum.artistId, artistId),
            exists(
              db
                .select({ one: sql`1` })
                .from(musicTrack)
                .innerJoin(
                  musicTrackArtist,
                  eq(musicTrackArtist.mediaItemId, musicTrack.mediaItemId),
                )
                .where(
                  and(
                    eq(musicTrack.albumId, musicAlbum.id),
                    eq(musicTrackArtist.artistId, artistId),
                  ),
                ),
            ),
          ),
          [desc(sql`coalesce(${musicAlbum.year}, 0)`)],
          200,
        ),
        tracksWhere(
          viewer,
          credited,
          [
            desc(
              sql`(select count(*) from ${favourite} where ${favourite.mediaItemId} = ${mediaItem.id})`,
            ),
            desc(sql`coalesce(${musicAlbum.year}, 0)`),
            ...inAlbumOrder,
          ],
          POPULAR_LIMIT,
        ),
      ]);

      return { artist, albums, appearsOn, popular };
    },

    listTracks: async (viewer, ids) => {
      if (ids.length === 0) {
        return [];
      }

      const found = await tracksWhere(viewer, inArray(mediaItem.id, [...ids]), [], ids.length);
      const byId = new Map(found.map((track) => [track.id, track]));

      return ids.flatMap((id) => {
        const track = byId.get(id);

        return track === undefined ? [] : [track];
      });
    },

    listLiked: async (viewer) => {
      const profileId = profileOf(viewer);

      if (profileId === null) {
        return [];
      }

      return tracksWhere(
        viewer,
        isLikedBy(db, profileId),
        [
          desc(
            sql`(select ${favourite.keptAt} from ${favourite} where ${favourite.mediaItemId} = ${mediaItem.id} and ${favourite.profileId} = ${profileId})`,
          ),
        ],
        LIKED_LIMIT,
      );
    },

    listSongs: async (viewer, query) => {
      const profileId = profileOf(viewer);
      const typed = query.q ?? "";
      const named = jsonTextElements(musicAlbum.genres, "genre");
      const condition = and(
        typed === ""
          ? undefined
          : or(
              answersSearch(typed, { copies: [mediaItem.searchTitle], shown: [mediaItem.title] }),
              answersSearch(typed, { copies: [musicAlbum.searchTitle], shown: [musicAlbum.title] }),
              exists(
                db
                  .select({ one: sql`1` })
                  .from(musicTrackArtist)
                  .innerJoin(musicArtist, eq(musicArtist.id, musicTrackArtist.artistId))
                  .where(
                    and(
                      eq(musicTrackArtist.mediaItemId, mediaItem.id),
                      answersSearch(typed, {
                        copies: [musicArtist.searchName],
                        shown: [musicArtist.name],
                      }),
                    ),
                  ),
              ),
            ),
        query.genre === undefined
          ? undefined
          : sql`(select count(*) from ${named.rows} where ${named.value} = ${query.genre}) > 0`,
        query.liked === true
          ? profileId === null
            ? sql`1 = 0`
            : isLikedBy(db, profileId)
          : undefined,
        query.quality === undefined
          ? undefined
          : eq(musicTrack.isLossless, query.quality === "lossless"),
      );
      const sortedBy: Record<MusicSongsQuery["sort"], SQL | Column> = {
        title: sql`lower(coalesce(${mediaItem.sortTitle}, ${mediaItem.title}))`,
        artist: sql`(select ${musicArtist.nameKey} from ${musicArtist} where ${musicArtist.id} = ${musicAlbum.artistId})`,
        album: musicAlbum.titleKey,
        year: musicAlbum.year,
        added: mediaItem.addedAt,
        length: mediaItem.durationSeconds,
        plays:
          profileId === null
            ? sql`0`
            : sql`(select count(*) from ${musicPlay} where ${musicPlay.trackId} = ${mediaItem.id} and ${musicPlay.profileId} = ${profileId})`,
      };
      const [tracks, totals] = await Promise.all([
        tracksWhere(
          viewer,
          condition,
          [
            nullsLast(sortedBy[query.sort], query.order),
            asc(musicAlbum.titleKey),
            ...inAlbumOrder,
            asc(mediaItem.id),
          ],
          query.limit,
          query.offset,
        ),
        db
          .select({
            total: count(),
            seconds: sql<number>`coalesce(sum(${mediaItem.durationSeconds}), 0)`.mapWith(Number),
          })
          .from(musicTrack)
          .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
          .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
          .innerJoin(library, eq(library.id, mediaItem.libraryId))
          .where(and(condition, trackVisible(viewer))),
      ]);

      return {
        tracks,
        total: totals[0]?.total ?? 0,
        totalSeconds: totals[0]?.seconds ?? 0,
      };
    },

    listGenres: async (viewer) => {
      const genre = jsonTextElements(musicAlbum.genres, "genre");
      const rows = await db
        .select({ value: genre.value })
        .from(sql`${musicAlbum}, ${genre.rows}`)
        .where(
          exists(
            db
              .select({ one: sql`1` })
              .from(musicTrack)
              .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
              .innerJoin(library, eq(library.id, mediaItem.libraryId))
              .where(and(eq(musicTrack.albumId, musicAlbum.id), trackVisible(viewer))),
          ),
        )
        .groupBy(genre.value)
        .orderBy(asc(genre.value));

      return rows.map((row) => row.value);
    },

    countGenres,

    listInGenre: (viewer, genre, page) => {
      const named = jsonTextElements(musicAlbum.genres, "genre");

      return tracksWhere(
        viewer,
        sql`(select count(*) from ${named.rows} where ${named.value} = ${genre}) > 0`,
        [asc(musicAlbum.titleKey), asc(musicAlbum.id), ...inAlbumOrder],
        page.limit,
        page.offset,
      );
    },

    listCatalogue: async (viewer) => {
      const songs = await db
        .select({
          id: mediaItem.id,
          title: mediaItem.title,
          albumId: musicTrack.albumId,
          hasArtwork: truth(sql`${musicAlbum.artworkPath} is not null`),
          year: musicAlbum.year,
          genres: musicAlbum.genres,
        })
        .from(musicTrack)
        .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
        .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .where(trackVisible(viewer));
      const credits = await db
        .select({
          mediaItemId: musicTrackArtist.mediaItemId,
          id: musicArtist.id,
          name: musicArtist.name,
        })
        .from(musicTrackArtist)
        .innerJoin(musicArtist, eq(musicArtist.id, musicTrackArtist.artistId))
        .innerJoin(mediaItem, eq(mediaItem.id, musicTrackArtist.mediaItemId))
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .where(trackVisible(viewer))
        .orderBy(asc(musicTrackArtist.position));
      const byTrack = new Map<string, { id: string; name: string }[]>();

      for (const credit of credits) {
        addToGroup(byTrack, credit.mediaItemId, { id: credit.id, name: credit.name });
      }

      const turn = takeTurns();
      const catalogue = [];

      for (const song of songs) {
        await turn();
        catalogue.push({
          id: song.id,
          title: song.title,
          albumId: song.albumId,
          hasArtwork: song.hasArtwork,
          year: song.year,
          genres: NamesSchema.parse(song.genres),
          artists: byTrack.get(song.id) ?? [],
        });
      }

      return catalogue;
    },

    listPicks: async (viewer, seedIds, limit) => {
      const seeds = [...seedIds];
      const profileId = profileOf(viewer);

      if (seeds.length === 0) {
        return [];
      }

      const credited = await db
        .selectDistinct({ id: musicTrackArtist.artistId })
        .from(musicTrackArtist)
        .where(inArray(musicTrackArtist.mediaItemId, seeds));
      const shelved = await db
        .selectDistinct({ genres: musicAlbum.genres })
        .from(musicTrack)
        .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
        .where(inArray(musicTrack.mediaItemId, seeds));
      const artists = credited.map((row) => row.id);
      const genres = [...new Set(shelved.flatMap((row) => NamesSchema.parse(row.genres)))];

      const byTheirArtists =
        artists.length === 0
          ? sql`false`
          : exists(
              db
                .select({ one: sql`1` })
                .from(musicTrackArtist)
                .where(
                  and(
                    eq(musicTrackArtist.mediaItemId, mediaItem.id),
                    inArray(musicTrackArtist.artistId, artists),
                  ),
                ),
            );
      const albumGenre = jsonTextElements(musicAlbum.genres, "genre");
      const inTheirGenres =
        genres.length === 0
          ? sql`false`
          : sql`(select count(*) from ${albumGenre.rows} where ${albumGenre.value} in (${sql.join(
              genres.map((genre) => sql`${genre}`),
              sql`, `,
            )})) > 0`;
      const isLiked = profileId === null ? sql`false` : isLikedBy(db, profileId);
      const byFollowed = profileId === null ? sql`false` : isByAFollowedArtist(db, profileId);

      return tracksWhere(
        viewer,
        and(
          notInArray(mediaItem.id, seeds),
          or(byTheirArtists, inTheirGenres, isLiked, byFollowed),
        ),
        [
          desc(
            sql`(case when ${byTheirArtists} then 3 else 0 end) + (case when ${inTheirGenres} then 2 else 0 end) + (case when ${isLiked} then 2 else 0 end) + (case when ${byFollowed} then 1 else 0 end) + ${random()} * 3`,
          ),
        ],
        limit,
      );
    },

    search: async (viewer, query) => {
      const typed = query.trim();

      if (typed === "") {
        return { tracks: [], albums: [], artists: [] };
      }

      /**
       * Puts what is called exactly what was typed ahead of what only holds it.
       *
       * @param copy - The copy of the name kept for searching.
       * @param shown - The name.
       * @returns The ordering.
       */
      const exactFirst = (copy: Column, shown: Column) =>
        asc(sql`case when ${namedExactly(typed, { copy, shown })} then 0 else 1 end`);

      const [tracks, albums, artists] = await Promise.all([
        tracksWhere(
          viewer,
          answersSearch(typed, { copies: [mediaItem.searchTitle], shown: [mediaItem.title] }),
          [
            exactFirst(mediaItem.searchTitle, mediaItem.title),
            asc(sql`length(${mediaItem.title})`),
            asc(mediaItem.title),
          ],
          SEARCH_LIMIT,
        ),
        albumsWhere(
          viewer,
          answersSearch(typed, { copies: [musicAlbum.searchTitle], shown: [musicAlbum.title] }),
          [
            exactFirst(musicAlbum.searchTitle, musicAlbum.title),
            asc(sql`length(${musicAlbum.title})`),
          ],
          SEARCH_LIMIT,
        ),
        artistsWhere(
          viewer,
          and(
            isAnAct,
            answersSearch(typed, { copies: [musicArtist.searchName], shown: [musicArtist.name] }),
          ),
          [
            exactFirst(musicArtist.searchName, musicArtist.name),
            asc(sql`length(${musicArtist.name})`),
          ],
          SEARCH_LIMIT,
        ),
      ]);

      return { tracks, albums, artists };
    },

    readLyrics: async (viewer, trackId) => {
      const found = await visibleTrackFile(viewer, trackId);

      return found === null || found.lyrics === null || !hasRealWords(found.lyrics)
        ? null
        : parseLyrics(found.lyrics);
    },

    readTrackFile: async (viewer, trackId) => {
      const found = await visibleTrackFile(viewer, trackId);

      return found === null
        ? null
        : {
            path: found.path,
            codec: found.codec,
            container: found.container,
            isLossless: found.isLossless,
            bitrateKbps: found.bitrateKbps,
          };
    },

    readAlbumArtwork: async (viewer, albumId) => {
      const [row] = await db
        .select({ path: musicAlbum.artworkPath })
        .from(musicAlbum)
        .innerJoin(library, eq(library.id, musicAlbum.libraryId))
        .where(
          and(
            eq(musicAlbum.id, albumId),
            isNotNull(musicAlbum.artworkPath),
            librariesVisibleToViewer(db, viewer),
          ),
        )
        .limit(1);

      return row?.path ?? null;
    },

    readArtistImage: async (viewer, artistId) => {
      const [row] = await db
        .select({ path: musicArtist.imagePath })
        .from(musicArtist)
        .innerJoin(library, eq(library.id, musicArtist.libraryId))
        .where(
          and(
            eq(musicArtist.id, artistId),
            isNotNull(musicArtist.imagePath),
            librariesVisibleToViewer(db, viewer),
          ),
        )
        .limit(1);

      return row?.path ?? null;
    },

    readArtistBanner: async (viewer, artistId) => {
      const [row] = await db
        .select({ path: musicArtist.bannerPath })
        .from(musicArtist)
        .innerJoin(library, eq(library.id, musicArtist.libraryId))
        .where(
          and(
            eq(musicArtist.id, artistId),
            isNotNull(musicArtist.bannerPath),
            librariesVisibleToViewer(db, viewer),
          ),
        )
        .limit(1);

      return row?.path ?? null;
    },

    readArtistPicture: async (viewer, artistId) => {
      const coverAlbum = sql<
        string | null
      >`(select ${musicAlbum.artworkPath} from ${musicAlbum} where ${musicAlbum.artistId} = ${musicArtist.id} and ${musicAlbum.artworkPath} is not null order by ${nullsLast(musicAlbum.year, "desc")} limit 1)`;
      const [row] = await db
        .select({ own: musicArtist.imagePath, cover: coverAlbum })
        .from(musicArtist)
        .innerJoin(library, eq(library.id, musicArtist.libraryId))
        .where(and(eq(musicArtist.id, artistId), librariesVisibleToViewer(db, viewer)))
        .limit(1);

      return row?.own ?? row?.cover ?? null;
    },

    keepArtist: async (profileId, artistId) => {
      const [known] = await db
        .select({ id: musicArtist.id })
        .from(musicArtist)
        .where(eq(musicArtist.id, artistId))
        .limit(1);

      if (known === undefined) {
        return false;
      }

      await insertUnlessPresent(db, favouriteArtist, {
        values: [{ profileId, artistId }],
        target: [favouriteArtist.profileId, favouriteArtist.artistId],
      });

      return true;
    },

    dropArtist: async (profileId, artistId) => {
      const dropped = await db
        .delete(favouriteArtist)
        .where(
          and(eq(favouriteArtist.profileId, profileId), eq(favouriteArtist.artistId, artistId)),
        );

      return countAffected(dropped) > 0;
    },
  };
};

export { createDatabaseMusicService };
