import { artistHasSomethingStillThere } from "@ValenceServer/visibility/artistHasSomethingStillThere";
import { albumHasSomethingStillThere } from "@ValenceServer/visibility/albumHasSomethingStillThere";
import { isNotExcluded } from "@ValenceServer/visibility/isNotExcluded";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNotNull, isNull, like, lt, ne, notExists, or, sql } from "drizzle-orm";
import { truth } from "@ValenceDatabase/truth";
import {
  library,
  mediaItem,
  musicAlbum,
  musicArtist,
  musicArtistAlias,
  musicTrack,
  musicTrackArtist,
} from "@ValenceServer/db/Schema";
import { countAffected } from "@ValenceDatabase/countAffected";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { upsert } from "@ValenceDatabase/upsert";
import { likeLiterally } from "@ValenceDatabase/likeLiterally";
import { isMisreadOf, REPLACEMENT } from "@ValenceServer/music/isMisreadOf";
import { nameKey } from "@ValenceServer/music/nameKey";
import { partsOfCredit } from "@ValenceCore/functions/partsOfCredit";
import { sortNameFor } from "@ValenceServer/music/sortNameFor";
import { isStillThere } from "@ValenceServer/music/isStillThere";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { MusicStore } from "@ValenceServer/music/scanMusicLibrary";
import type { EnrichingStore } from "@ValenceServer/music/web/EnrichingStore";
import type { AlbumCorrectingStore } from "@ValenceServer/music/web/AlbumCorrectingStore";
import type { ArtistMergingStore } from "@ValenceServer/music/ArtistMergingStore";
import { mergeArtists } from "@ValenceServer/music/mergeArtists";

/**
 * Deletes the albums a scan left with no tracks and the artists left with neither an album nor a
 * credit, so removing a record from the disk takes it off every page it was on.
 *
 * @param db - The database.
 * @param libraryId - The library that was scanned.
 */
const pruneEmpty = async (db: AnyValenceDatabase, libraryId: string): Promise<void> => {
  await db.delete(musicAlbum).where(
    and(
      eq(musicAlbum.libraryId, libraryId),
      notExists(
        db
          .select({ one: sql`1` })
          .from(musicTrack)
          .where(eq(musicTrack.albumId, musicAlbum.id)),
      ),
    ),
  );

  await db.delete(musicArtist).where(
    and(
      eq(musicArtist.libraryId, libraryId),
      notExists(
        db
          .select({ one: sql`1` })
          .from(musicAlbum)
          .where(eq(musicAlbum.artistId, musicArtist.id)),
      ),
      notExists(
        db
          .select({ one: sql`1` })
          .from(musicTrackArtist)
          .where(eq(musicTrackArtist.artistId, musicArtist.id)),
      ),
    ),
  );
};

/**
 * Finds the one artist a name and a misreading of it are both meant for: the cleanly read artist a
 * name with a replacement character stands for, or the misread artist a cleanly read name puts
 * right. Where more than one could be meant, none is chosen.
 *
 * @param db - The database.
 * @param libraryId - The library.
 * @param name - The name being kept.
 * @returns The artist, or nothing.
 */
const misreadArtist = async (
  db: AnyValenceDatabase,
  libraryId: string,
  name: string,
): Promise<{ id: string; imagePath: string | null; mbid: string | null } | null> => {
  const isMisread = name.includes(REPLACEMENT);
  const [longest = ""] = nameKey(name)
    .split(REPLACEMENT)
    .toSorted((one, other) => other.length - one.length);

  const couldBeMisread = isMisread || /\P{ASCII}/u.test(name);

  if (!couldBeMisread || (isMisread && longest.trim().length < 2)) {
    return null;
  }

  const candidates = await db
    .select({
      id: musicArtist.id,
      name: musicArtist.name,
      imagePath: musicArtist.imagePath,
      mbid: musicArtist.musicbrainzId,
    })
    .from(musicArtist)
    .where(
      and(
        eq(musicArtist.libraryId, libraryId),
        isMisread
          ? like(musicArtist.nameKey, `%${likeLiterally(longest)}%`)
          : like(musicArtist.name, `%${REPLACEMENT}%`),
      ),
    );
  const fitting = candidates.filter((row) =>
    isMisread ? isMisreadOf(name, row.name) : isMisreadOf(row.name, name),
  );

  return fitting.length === 1 ? (fitting[0] ?? null) : null;
};

/**
 * Where a music scan writes: artists, albums and tracks, each found by what makes it the same one
 * again rather than inserted twice.
 *
 * A track is a media item like a film or an episode, with what only music has kept beside it. That
 * is what lets a favourite, a playlist, a hidden item or a blocked library work the same on a song as
 * on anything else, rather than music growing a copy of each. The video columns a media item needs
 * are written as what they are for a track — no video, no size.
 *
 * An artist is found again by the MusicBrainz id tagged for them, so a credit under another spelling
 * joins the artist it names — the one whose name was read cleanly, where a misread one shares the id,
 * and the clean name puts a misread one right — then by name. An id kept on a joint credit such as "One & Another" is
 * never followed, since it belongs to only one of them. A name misread from a tag in the wrong
 * encoding joins the artist it was misread from, and the clean name puts it right.
 *
 * It also keeps what was found on the web for what the files left out, and remembers what has been
 * looked up so it is not asked about again. Words found on the web are kept through a rescan that
 * finds none in the file, rather than being wiped and fetched again.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabaseMusicStore = (
  db: AnyValenceDatabase,
): MusicStore &
  EnrichingStore &
  AlbumCorrectingStore &
  ArtistMergingStore & {
    setAside: NonNullable<MusicStore["setAside"]>;
    markFound: NonNullable<MusicStore["markFound"]>;
    listMissingSince: NonNullable<MusicStore["listMissingSince"]>;
  } => ({
  listStored: (libraryId) =>
    db
      .select({
        path: mediaItem.path,
        sizeBytes: mediaItem.sizeBytes,
        modifiedAtMs: mediaItem.modifiedAtMs,
        lyricsModifiedAtMs: musicTrack.lyricsModifiedAtMs,
        missingSince: mediaItem.missingSince,
        excludedAt: mediaItem.excludedAt,
      })
      .from(mediaItem)
      .innerJoin(musicTrack, eq(musicTrack.mediaItemId, mediaItem.id))
      .where(eq(mediaItem.libraryId, libraryId)),

  keepArtist: async (libraryId, name, musicbrainzId) => {
    const key = nameKey(name);
    const aliases = await db
      .select({
        id: musicArtist.id,
        imagePath: musicArtist.imagePath,
        name: musicArtist.name,
        nameKey: musicArtistAlias.nameKey,
      })
      .from(musicArtistAlias)
      .innerJoin(musicArtist, eq(musicArtist.id, musicArtistAlias.artistId))
      .where(
        and(
          eq(musicArtistAlias.libraryId, libraryId),
          musicbrainzId === null
            ? eq(musicArtistAlias.nameKey, key)
            : or(
                eq(musicArtistAlias.nameKey, key),
                eq(musicArtistAlias.musicbrainzId, musicbrainzId),
              ),
        ),
      )
      .orderBy(musicArtistAlias.mergedAt);
    const isJoint = partsOfCredit(name).length > 1;
    const merged =
      aliases.find((alias) => alias.nameKey === key) ??
      aliases.find((alias) => isJoint || partsOfCredit(alias.name).length === 1);

    if (merged !== undefined) {
      return { id: merged.id, hasImage: merged.imagePath !== null };
    }

    const identified =
      musicbrainzId === null
        ? []
        : await db
            .select({
              id: musicArtist.id,
              name: musicArtist.name,
              imagePath: musicArtist.imagePath,
            })
            .from(musicArtist)
            .where(
              and(
                eq(musicArtist.libraryId, libraryId),
                eq(musicArtist.musicbrainzId, musicbrainzId),
              ),
            )
            .orderBy(musicArtist.addedAt, musicArtist.id);
    const usable = identified.filter((row) => partsOfCredit(row.name).length === 1);
    const same = usable.find((row) => !row.name.includes(REPLACEMENT)) ?? usable[0];
    const isMisread = name.includes(REPLACEMENT);

    if (same !== undefined) {
      if (same.name.includes(REPLACEMENT) && !isMisread) {
        const [taken] = await db
          .select({ id: musicArtist.id })
          .from(musicArtist)
          .where(
            and(
              eq(musicArtist.libraryId, libraryId),
              eq(musicArtist.nameKey, key),
              ne(musicArtist.id, same.id),
            ),
          )
          .limit(1);

        if (taken === undefined) {
          await db
            .update(musicArtist)
            .set({ name: name.trim(), nameKey: key, sortName: sortNameFor(name) })
            .where(eq(musicArtist.id, same.id));
        }
      }

      return { id: same.id, hasImage: same.imagePath !== null };
    }

    const meant = isMisread ? await misreadArtist(db, libraryId, name) : null;

    if (meant !== null) {
      return { id: meant.id, hasImage: meant.imagePath !== null };
    }

    const found = () =>
      db
        .select({
          id: musicArtist.id,
          imagePath: musicArtist.imagePath,
          mbid: musicArtist.musicbrainzId,
        })
        .from(musicArtist)
        .where(and(eq(musicArtist.libraryId, libraryId), eq(musicArtist.nameKey, key)))
        .limit(1);

    const [known] = await found();

    if (known !== undefined) {
      if (known.mbid === null && musicbrainzId !== null) {
        await db.update(musicArtist).set({ musicbrainzId }).where(eq(musicArtist.id, known.id));
      }

      return { id: known.id, hasImage: known.imagePath !== null };
    }

    const misread = isMisread ? null : await misreadArtist(db, libraryId, name);

    if (misread !== null) {
      await db
        .update(musicArtist)
        .set({
          name: name.trim(),
          nameKey: key,
          sortName: sortNameFor(name),
          ...(misread.mbid === null && musicbrainzId !== null ? { musicbrainzId } : {}),
        })
        .where(eq(musicArtist.id, misread.id));

      return { id: misread.id, hasImage: misread.imagePath !== null };
    }

    await insertUnlessPresent(db, musicArtist, {
      values: [
        {
          id: randomUUID(),
          libraryId,
          name: name.trim(),
          nameKey: key,
          sortName: sortNameFor(name),
          musicbrainzId,
        },
      ],
      target: [musicArtist.libraryId, musicArtist.nameKey],
    });

    const [made] = await found();

    return {
      id: made?.id ?? "",
      hasImage: made?.imagePath !== null && made?.imagePath !== undefined,
    };
  },

  keepAlbum: async (row) => {
    const key = nameKey(row.title);
    const found = () =>
      db
        .select({
          id: musicAlbum.id,
          artworkPath: musicAlbum.artworkPath,
          isCorrected: musicAlbum.isCorrected,
        })
        .from(musicAlbum)
        .where(
          and(
            eq(musicAlbum.libraryId, row.libraryId),
            eq(musicAlbum.artistId, row.artistId),
            eq(musicAlbum.titleKey, key),
          ),
        )
        .limit(1);

    const [known] = await found();

    if (known !== undefined) {
      const learnt = {
        ...(row.year === null ? {} : { year: row.year }),
        ...(row.genres.length === 0 ? {} : { genres: row.genres }),
        ...(row.musicbrainzId === null || known.isCorrected
          ? {}
          : { musicbrainzId: row.musicbrainzId }),
        ...(row.releaseGroupMusicbrainzId === null || known.isCorrected
          ? {}
          : { releaseGroupMusicbrainzId: row.releaseGroupMusicbrainzId }),
        ...(row.isCompilation ? { isCompilation: true } : {}),
      };

      if (Object.keys(learnt).length > 0) {
        await db.update(musicAlbum).set(learnt).where(eq(musicAlbum.id, known.id));
      }

      return {
        id: known.id,
        hasArtwork: known.artworkPath !== null,
        isCorrected: known.isCorrected,
      };
    }

    await insertUnlessPresent(db, musicAlbum, {
      values: [
        {
          id: randomUUID(),
          libraryId: row.libraryId,
          artistId: row.artistId,
          title: row.title.trim(),
          titleKey: key,
          year: row.year,
          genres: row.genres,
          isCompilation: row.isCompilation,
          musicbrainzId: row.musicbrainzId,
          releaseGroupMusicbrainzId: row.releaseGroupMusicbrainzId,
        },
      ],
      target: [musicAlbum.libraryId, musicAlbum.artistId, musicAlbum.titleKey],
    });

    const [made] = await found();

    return {
      id: made?.id ?? "",
      hasArtwork: made?.artworkPath !== null && made?.artworkPath !== undefined,
      isCorrected: made?.isCorrected === true,
    };
  },

  keepTrack: async (row) => {
    const [before] = await db
      .select({ modifiedAtMs: mediaItem.modifiedAtMs })
      .from(mediaItem)
      .where(and(eq(mediaItem.libraryId, row.libraryId), eq(mediaItem.path, row.path)));
    const isTheSameFile = before?.modifiedAtMs === row.modifiedAtMs;
    const described = {
      title: row.title,
      year: row.year,
      sizeBytes: row.sizeBytes,
      modifiedAtMs: row.modifiedAtMs,
      container: row.container,
      durationSeconds: row.durationSeconds,
      bitrateKbps: row.bitrateKbps,
      genres: row.genres,
      updatedAt: new Date(),
    };

    await upsert(db, mediaItem, {
      values: [
        {
          id: randomUUID(),
          libraryId: row.libraryId,
          path: row.path,
          ...described,
          videoCodec: "none",
          videoRange: "none",
          width: 0,
          height: 0,
          audioStreams: [],
          subtitleStreams: [],
        },
      ],
      target: [mediaItem.libraryId, mediaItem.path],
      set: described,
    });

    const [saved] = await db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(and(eq(mediaItem.libraryId, row.libraryId), eq(mediaItem.path, row.path)));

    if (saved === undefined) {
      return;
    }

    const music = {
      albumId: row.albumId,
      discNumber: row.discNumber,
      trackNumber: row.trackNumber,
      codec: row.codec,
      isLossless: row.isLossless,
      isExplicit: row.isExplicit,
      bitDepth: row.bitDepth,
      sampleRate: row.sampleRate,
      lyricsModifiedAtMs: row.lyricsModifiedAtMs,
    };

    const ownLyrics = {
      lyrics: row.lyrics,
      lyricsAreSynced: row.lyrics !== null && /\[\d{1,3}:\d{1,2}/.test(row.lyrics),
    };

    const keptLyrics =
      row.lyrics === null
        ? {
            lyrics: sql<
              string | null
            >`case when ${musicTrack.lyricsLookedUpAt} is not null then ${musicTrack.lyrics} else null end`,
            lyricsAreSynced: sql<boolean>`case when ${musicTrack.lyricsLookedUpAt} is not null then ${musicTrack.lyricsAreSynced} else false end`,
          }
        : ownLyrics;

    const tagged = {
      trackGainDb: row.loudness?.trackGainDb ?? null,
      trackPeak: row.loudness?.trackPeak ?? null,
      albumGainDb: row.loudness?.albumGainDb ?? null,
      albumPeak: row.loudness?.albumPeak ?? null,
      loudnessTriedAt: null,
    };
    const loudness = row.loudness === null && isTheSameFile ? {} : tagged;

    await upsert(db, musicTrack, {
      values: [{ mediaItemId: saved.id, ...music, ...ownLyrics, ...tagged }],
      target: musicTrack.mediaItemId,
      set: { ...music, ...keptLyrics, ...loudness },
    });

    await db.delete(musicTrackArtist).where(eq(musicTrackArtist.mediaItemId, saved.id));

    await insertUnlessPresent(db, musicTrackArtist, {
      values: row.artistIds.map((artistId, position) => ({
        mediaItemId: saved.id,
        artistId,
        position,
      })),
      target: [musicTrackArtist.mediaItemId, musicTrackArtist.artistId],
    });
  },

  forgetMissingArtwork: async (libraryId) => {
    const albums = await db
      .select({ id: musicAlbum.id, artistId: musicAlbum.artistId, path: musicAlbum.artworkPath })
      .from(musicAlbum)
      .where(and(eq(musicAlbum.libraryId, libraryId), isNotNull(musicAlbum.artworkPath)));
    const artists = await db
      .select({ id: musicArtist.id, path: musicArtist.imagePath })
      .from(musicArtist)
      .where(and(eq(musicArtist.libraryId, libraryId), isNotNull(musicArtist.imagePath)));
    const lostAlbums: string[] = [];
    const lostArtists = new Set<string>();

    for (const album of albums) {
      if (!(await isStillThere(album.path ?? ""))) {
        lostAlbums.push(album.id);
      }
    }

    for (const artist of artists) {
      if (!(await isStillThere(artist.path ?? ""))) {
        lostArtists.add(artist.id);
      }
    }

    if (lostAlbums.length > 0) {
      await db
        .update(musicAlbum)
        .set({ artworkPath: null, lookedUpAt: null })
        .where(inArray(musicAlbum.id, lostAlbums));
    }

    if (lostArtists.size > 0) {
      await db
        .update(musicArtist)
        .set({ imagePath: null, pictureUrl: null, lookedUpAt: null })
        .where(inArray(musicArtist.id, [...lostArtists]));
    }

    const theirAlbums =
      lostArtists.size === 0
        ? []
        : await db
            .select({ id: musicAlbum.id })
            .from(musicAlbum)
            .where(inArray(musicAlbum.artistId, [...lostArtists]));
    const wanted = [...new Set([...lostAlbums, ...theirAlbums.map((album) => album.id)])];

    if (wanted.length === 0) {
      return [];
    }

    const tracks = await db
      .select({ path: mediaItem.path })
      .from(musicTrack)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .where(inArray(musicTrack.albumId, wanted));

    return tracks.map((track) => track.path);
  },

  listArtistAliases: async (artistId) => {
    const [artist] = await db
      .select({ id: musicArtist.id })
      .from(musicArtist)
      .where(eq(musicArtist.id, artistId));

    if (artist === undefined) {
      return null;
    }

    const aliases = await db
      .select({ name: musicArtistAlias.name })
      .from(musicArtistAlias)
      .where(eq(musicArtistAlias.artistId, artistId))
      .orderBy(musicArtistAlias.name);

    return aliases.map((alias) => alias.name);
  },

  mergeArtists: (artistId, otherIds) => mergeArtists(db, artistId, otherIds),

  separateArtistAlias: async (artistId, name) => {
    const [artist] = await db
      .select({ libraryId: musicArtist.libraryId, musicbrainzId: musicArtist.musicbrainzId })
      .from(musicArtist)
      .where(eq(musicArtist.id, artistId));

    if (artist === undefined) {
      return null;
    }

    const isTheAlias = and(
      eq(musicArtistAlias.libraryId, artist.libraryId),
      eq(musicArtistAlias.nameKey, nameKey(name)),
      eq(musicArtistAlias.artistId, artistId),
    );
    const [alias] = await db
      .select({ musicbrainzId: musicArtistAlias.musicbrainzId })
      .from(musicArtistAlias)
      .where(isTheAlias);

    if (alias === undefined) {
      return null;
    }

    await db.delete(musicArtistAlias).where(isTheAlias);

    if (alias.musicbrainzId !== null && alias.musicbrainzId === artist.musicbrainzId) {
      await db.update(musicArtist).set({ musicbrainzId: null }).where(eq(musicArtist.id, artistId));
    }

    const tracks = await db
      .select({ path: mediaItem.path })
      .from(musicTrack)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
      .where(
        or(
          eq(musicAlbum.artistId, artistId),
          inArray(
            musicTrack.mediaItemId,
            db
              .select({ id: musicTrackArtist.mediaItemId })
              .from(musicTrackArtist)
              .where(eq(musicTrackArtist.artistId, artistId)),
          ),
        ),
      );

    return { libraryId: artist.libraryId, paths: tracks.map((track) => track.path) };
  },

  matchArtist: async (artistId, musicbrainzId) => {
    const [artist] = await db
      .select({ libraryId: musicArtist.libraryId })
      .from(musicArtist)
      .where(eq(musicArtist.id, artistId));

    if (artist === undefined) {
      return null;
    }

    const holders =
      musicbrainzId === null
        ? []
        : await db
            .select({ id: musicArtist.id, name: musicArtist.name })
            .from(musicArtist)
            .where(
              and(
                eq(musicArtist.libraryId, artist.libraryId),
                eq(musicArtist.musicbrainzId, musicbrainzId),
                ne(musicArtist.id, artistId),
              ),
            )
            .orderBy(musicArtist.addedAt, musicArtist.id);
    const holder = holders.find((row) => partsOfCredit(row.name).length === 1);

    if (holder !== undefined) {
      await mergeArtists(db, holder.id, [artistId]);

      return { artistId: holder.id };
    }

    await db.update(musicArtist).set({ musicbrainzId }).where(eq(musicArtist.id, artistId));

    return { artistId };
  },

  correctAlbum: async (albumId, releaseGroupId, artworkPath) => {
    const changed = await db
      .update(musicAlbum)
      .set({
        releaseGroupMusicbrainzId: releaseGroupId,
        musicbrainzId: null,
        isCorrected: true,
        lookedUpAt: new Date(),
        ...(artworkPath === null ? {} : { artworkPath }),
      })
      .where(eq(musicAlbum.id, albumId));

    return countAffected(changed) > 0;
  },

  forgetAlbumCorrection: async (albumId) => {
    const changed = await db
      .update(musicAlbum)
      .set({ isCorrected: false, artworkPath: null, lookedUpAt: null })
      .where(eq(musicAlbum.id, albumId));

    return countAffected(changed) > 0;
  },

  setAlbumArtwork: async (albumId, path) => {
    await db.update(musicAlbum).set({ artworkPath: path }).where(eq(musicAlbum.id, albumId));
  },

  setArtistImage: async (artistId, path, pictureUrl: string | null = null) => {
    await db
      .update(musicArtist)
      .set({ imagePath: path, pictureUrl })
      .where(eq(musicArtist.id, artistId));
  },

  setArtistPictureUrl: async (artistId, pictureUrl) => {
    await db.update(musicArtist).set({ pictureUrl }).where(eq(musicArtist.id, artistId));
  },

  setArtistBanner: async (artistId, path) => {
    await db.update(musicArtist).set({ bannerPath: path }).where(eq(musicArtist.id, artistId));
  },

  picturesKept: async (libraryId) => {
    const albums = await db
      .select({ id: musicAlbum.id, path: musicAlbum.artworkPath })
      .from(musicAlbum)
      .where(and(eq(musicAlbum.libraryId, libraryId), isNotNull(musicAlbum.artworkPath)));
    const artists = await db
      .select({ id: musicArtist.id, path: musicArtist.imagePath })
      .from(musicArtist)
      .where(and(eq(musicArtist.libraryId, libraryId), isNotNull(musicArtist.imagePath)));

    return [
      ...albums.flatMap((row) =>
        row.path === null ? [] : [{ kind: "album" as const, id: row.id, path: row.path }],
      ),
      ...artists.flatMap((row) =>
        row.path === null ? [] : [{ kind: "artist" as const, id: row.id, path: row.path }],
      ),
    ];
  },

  forgetPicture: async (kind, id) => {
    if (kind === "album") {
      await db
        .update(musicAlbum)
        .set({ artworkPath: null, lookedUpAt: null })
        .where(eq(musicAlbum.id, id));

      return;
    }

    await db
      .update(musicArtist)
      .set({ imagePath: null, pictureUrl: null, lookedUpAt: null })
      .where(eq(musicArtist.id, id));
  },

  removeByPaths: async (libraryId, paths) => {
    if (paths.length === 0) {
      return 0;
    }

    const removed = await db
      .delete(mediaItem)
      .where(and(eq(mediaItem.libraryId, libraryId), inArray(mediaItem.path, paths)));

    return countAffected(removed);
  },

  setAside: async (libraryId, paths, now) => {
    if (paths.length === 0) {
      return;
    }

    await db
      .update(mediaItem)
      .set({ missingSince: now })
      .where(
        and(
          eq(mediaItem.libraryId, libraryId),
          inArray(mediaItem.path, paths),
          isNull(mediaItem.missingSince),
        ),
      );
  },

  markFound: async (libraryId, paths) => {
    if (paths.length === 0) {
      return;
    }

    await db
      .update(mediaItem)
      .set({ missingSince: null })
      .where(and(eq(mediaItem.libraryId, libraryId), inArray(mediaItem.path, paths)));
  },

  listMissingSince: async (libraryId, before) => {
    const rows = await db
      .select({ path: mediaItem.path })
      .from(mediaItem)
      .innerJoin(musicTrack, eq(musicTrack.mediaItemId, mediaItem.id))
      .where(and(eq(mediaItem.libraryId, libraryId), lt(mediaItem.missingSince, before)));

    return rows.map((row) => row.path);
  },

  prune: (libraryId) => pruneEmpty(db, libraryId),

  markScanned: async (libraryId) => {
    await db.update(library).set({ lastScannedAt: new Date() }).where(eq(library.id, libraryId));
  },

  albumsToLookUp: async (libraryId, isAgain) =>
    db
      .select({
        id: musicAlbum.id,
        title: musicAlbum.title,
        artistName: musicArtist.name,
        musicbrainzId: musicAlbum.musicbrainzId,
      })
      .from(musicAlbum)
      .innerJoin(musicArtist, eq(musicArtist.id, musicAlbum.artistId))
      .where(
        and(
          eq(musicAlbum.libraryId, libraryId),
          isNull(musicAlbum.artworkPath),
          albumHasSomethingStillThere(db),
          isAgain ? undefined : isNull(musicAlbum.lookedUpAt),
        ),
      ),

  markAlbumLookedUp: async (albumId) => {
    await db.update(musicAlbum).set({ lookedUpAt: new Date() }).where(eq(musicAlbum.id, albumId));
  },

  artistsToLookUp: async (libraryId, isAgain) =>
    db
      .select({
        id: musicArtist.id,
        name: musicArtist.name,
        hasImage: truth(sql`${musicArtist.imagePath} is not null`),
        hasPictureUrl: truth(sql`${musicArtist.pictureUrl} is not null`),
        hasBanner: truth(sql`${musicArtist.bannerPath} is not null`),
      })
      .from(musicArtist)
      .where(
        and(
          eq(musicArtist.libraryId, libraryId),
          artistHasSomethingStillThere(db),
          isAgain
            ? undefined
            : or(isNull(musicArtist.lookedUpAt), isNull(musicArtist.bannerLookedUpAt)),
        ),
      ),

  markArtistLookedUp: async (artistId) => {
    await db
      .update(musicArtist)
      .set({ lookedUpAt: new Date(), bannerLookedUpAt: new Date() })
      .where(eq(musicArtist.id, artistId));
  },

  songsBy: async (artistId) =>
    db
      .select({ id: mediaItem.id, title: mediaItem.title })
      .from(musicTrackArtist)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrackArtist.mediaItemId))
      .where(and(eq(musicTrackArtist.artistId, artistId), isNotExcluded())),

  setVideo: async (trackId, videoKey) => {
    await db.update(musicTrack).set({ videoKey }).where(eq(musicTrack.mediaItemId, trackId));
  },

  songsWithoutLyrics: async (libraryId, isAgain) =>
    db
      .select({
        id: mediaItem.id,
        title: mediaItem.title,
        durationSeconds: mediaItem.durationSeconds,
        albumTitle: musicAlbum.title,
        artistName: sql<string>`coalesce((select ${musicArtist.name} from ${musicTrackArtist} join ${musicArtist} on ${musicArtist.id} = ${musicTrackArtist.artistId} where ${musicTrackArtist.mediaItemId} = ${mediaItem.id} order by ${musicTrackArtist.position} limit 1), '')`,
      })
      .from(musicTrack)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .innerJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
      .where(
        and(
          eq(mediaItem.libraryId, libraryId),
          isNull(musicTrack.lyrics),
          isNotExcluded(),
          isAgain ? undefined : isNull(musicTrack.lyricsLookedUpAt),
        ),
      ),

  keepFoundLyrics: async (trackId, lyrics) => {
    await db
      .update(musicTrack)
      .set({
        lyricsLookedUpAt: new Date(),
        ...(lyrics === null ? {} : { lyrics, lyricsAreSynced: /\[\d{1,3}:\d{1,2}/.test(lyrics) }),
      })
      .where(eq(musicTrack.mediaItemId, trackId));
  },
});

export { createDatabaseMusicStore };
