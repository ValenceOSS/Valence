import { and, eq, inArray } from "drizzle-orm";
import {
  favouriteArtist,
  musicAlbum,
  musicArtist,
  musicArtistAlias,
  musicTrack,
  musicTrackArtist,
} from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { partsOfCredit } from "@ValenceCore/functions/partsOfCredit";

/**
 * Folds other artists into one, for an administrator who knows they are the same: their albums,
 * their credits and who follows them all become the one artist's, an album both have under the same
 * title becomes one album, and each name folded in is remembered, with its MusicBrainz id, so a
 * scan files it under the one artist from then on. A joint credit such as "One & Another" passes on
 * no id, since the one it was tagged with belongs to only one of the artists it names.
 *
 * @param db - The database.
 * @param artistId - The artist the others become.
 * @param otherIds - The artists folded into it, all in its library.
 * @returns Whether they were merged, which they are not where any is missing or in another library.
 */
const mergeArtists = async (
  db: AnyValenceDatabase,
  artistId: string,
  otherIds: readonly string[],
): Promise<boolean> => {
  const wanted = [...new Set(otherIds)].filter((id) => id !== artistId);
  const [kept] = await db
    .select({ libraryId: musicArtist.libraryId, musicbrainzId: musicArtist.musicbrainzId })
    .from(musicArtist)
    .where(eq(musicArtist.id, artistId));

  if (kept === undefined || wanted.length === 0) {
    return false;
  }

  const others = await db
    .select({
      id: musicArtist.id,
      name: musicArtist.name,
      nameKey: musicArtist.nameKey,
      musicbrainzId: musicArtist.musicbrainzId,
    })
    .from(musicArtist)
    .where(and(inArray(musicArtist.id, wanted), eq(musicArtist.libraryId, kept.libraryId)));

  if (others.length !== wanted.length) {
    return false;
  }

  const ownIdOf = (other: (typeof others)[number]): string | null =>
    partsOfCredit(other.name).length === 1 ? other.musicbrainzId : null;

  await db.transaction(async (tx) => {
    const theirAlbums = await tx
      .select({ id: musicAlbum.id, titleKey: musicAlbum.titleKey })
      .from(musicAlbum)
      .where(inArray(musicAlbum.artistId, wanted));
    const ownAlbums = new Map(
      (
        await tx
          .select({ id: musicAlbum.id, titleKey: musicAlbum.titleKey })
          .from(musicAlbum)
          .where(eq(musicAlbum.artistId, artistId))
      ).map((album) => [album.titleKey, album.id]),
    );

    for (const album of theirAlbums) {
      const same = ownAlbums.get(album.titleKey);

      if (same === undefined) {
        await tx.update(musicAlbum).set({ artistId }).where(eq(musicAlbum.id, album.id));
        ownAlbums.set(album.titleKey, album.id);
      } else {
        await tx.update(musicTrack).set({ albumId: same }).where(eq(musicTrack.albumId, album.id));
        await tx.delete(musicAlbum).where(eq(musicAlbum.id, album.id));
      }
    }

    const credits = await tx
      .select({ mediaItemId: musicTrackArtist.mediaItemId, position: musicTrackArtist.position })
      .from(musicTrackArtist)
      .where(inArray(musicTrackArtist.artistId, wanted));
    const credited = new Set(
      (
        await tx
          .select({ mediaItemId: musicTrackArtist.mediaItemId })
          .from(musicTrackArtist)
          .where(eq(musicTrackArtist.artistId, artistId))
      ).map((credit) => credit.mediaItemId),
    );
    const newCredits = credits.filter((credit) => {
      const isNew = !credited.has(credit.mediaItemId);

      credited.add(credit.mediaItemId);

      return isNew;
    });

    if (newCredits.length > 0) {
      await tx
        .insert(musicTrackArtist)
        .values(newCredits.map((credit) => ({ ...credit, artistId })));
    }

    const followers = await tx
      .select({ profileId: favouriteArtist.profileId, keptAt: favouriteArtist.keptAt })
      .from(favouriteArtist)
      .where(inArray(favouriteArtist.artistId, wanted));
    const following = new Set(
      (
        await tx
          .select({ profileId: favouriteArtist.profileId })
          .from(favouriteArtist)
          .where(eq(favouriteArtist.artistId, artistId))
      ).map((follow) => follow.profileId),
    );
    const newFollowers = followers.filter((follow) => {
      const isNew = !following.has(follow.profileId);

      following.add(follow.profileId);

      return isNew;
    });

    if (newFollowers.length > 0) {
      await tx
        .insert(favouriteArtist)
        .values(newFollowers.map((follow) => ({ ...follow, artistId })));
    }

    await tx
      .update(musicArtistAlias)
      .set({ artistId })
      .where(inArray(musicArtistAlias.artistId, wanted));
    await tx.delete(musicArtistAlias).where(
      and(
        eq(musicArtistAlias.libraryId, kept.libraryId),
        inArray(
          musicArtistAlias.nameKey,
          others.map((other) => other.nameKey),
        ),
      ),
    );
    await tx.insert(musicArtistAlias).values(
      others.map((other) => ({
        libraryId: kept.libraryId,
        nameKey: other.nameKey,
        name: other.name,
        musicbrainzId: ownIdOf(other),
        artistId,
      })),
    );

    const adopted = others.map(ownIdOf).find((id) => id !== null) ?? null;

    if (kept.musicbrainzId === null && adopted !== null) {
      await tx
        .update(musicArtist)
        .set({ musicbrainzId: adopted })
        .where(eq(musicArtist.id, artistId));
    }

    await tx.delete(musicArtist).where(inArray(musicArtist.id, wanted));
  });

  return true;
};

export { mergeArtists };
