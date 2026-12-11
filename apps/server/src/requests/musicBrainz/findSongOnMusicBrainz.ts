import { z } from 'zod';
import { nameKey } from '@ValenceServer/music/nameKey';
import { reduceTitle } from '@ValenceCore/releases/reduceTitle';
import { baseTitleOf } from '@ValenceServer/requests/musicBrainz/baseTitleOf';
import { escapedForMusicBrainz } from '@ValenceServer/requests/musicBrainz/escapedForMusicBrainz';
import { isCreditedTo } from '@ValenceServer/requests/musicBrainz/isCreditedTo';
import { MusicBrainzReleaseGroupSchema } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleaseGroupSchema';
import { rankOfReleaseGroup } from '@ValenceServer/requests/musicBrainz/rankOfReleaseGroup';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

type FoundSong = { recordingId: string; albumMusicBrainzId: string };

const HITS = 25;

const UncreditedGroupSchema = MusicBrainzReleaseGroupSchema.omit({ 'artist-credit': true });

const RecordingsSchema = z.object({
  recordings: z
    .array(
      z
        .object({
          id: z.string(),
          title: z.string(),
          'artist-credit': MusicBrainzReleaseGroupSchema.shape['artist-credit'],
          releases: z
            .array(
              z
                .object({
                  id: z.string(),
                  status: z.string().nullable().catch(null),
                  'release-group': UncreditedGroupSchema,
                })
                .nullable()
                .catch(null),
            )
            .catch([]),
        })
        .nullable()
        .catch(null),
    )
    .catch([]),
});

/**
 * Whether two song or album titles are the same, give or take what an edition or a version adds.
 *
 * @param one - One title.
 * @param other - The other.
 * @returns Whether they are.
 */
const isSameName = (one: string, other: string): boolean =>
  nameKey(one) === nameKey(other) || nameKey(baseTitleOf(one)) === nameKey(baseTitleOf(other));

/**
 * Finds a song another service named, by its title and artist, as MusicBrainz knows it: the
 * recording, and the album to file it under — the release it was named on where the service said,
 * or else the album it named, or else the album the song is best known from, an album before a
 * single and either before a compilation. Only an official release counts, and only a recording of
 * that title credited to that artist is taken, so nothing is asked for that the person did not
 * mean; on the album, a recording titled exactly as asked comes before another version of it, and
 * then the one on the most releases.
 *
 * @param web - The way out to the web, paced as MusicBrainz asks.
 * @param song - The song.
 * @returns The recording and its album, or null where MusicBrainz knows none or cannot be asked.
 */
const findSongOnMusicBrainz = async (
  web: MusicWeb,
  song: PlaylistMissingSong,
): Promise<FoundSong | null> => {
  const query = `recording:"${escapedForMusicBrainz(song.title)}" AND artist:"${escapedForMusicBrainz(song.artist)}"`;
  const read = RecordingsSchema.safeParse(
    await web.json(
      `https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(query)}&fmt=json&limit=${HITS.toString()}`,
    ),
  );
  const pairs = (read.success ? read.data.recordings : []).flatMap((recording) => {
    if (
      recording === null ||
      !isSameName(recording.title, song.title) ||
      !isCreditedTo(recording, song.artist)
    ) {
      return [];
    }

    const official = recording.releases.flatMap((release) =>
      release === null || release.status?.toLowerCase() !== 'official' ? [] : [release],
    );

    return official.map((release) => ({
      recordingId: recording.id,
      isExact: reduceTitle(recording.title) === reduceTitle(song.title),
      releases: official.length,
      release,
    }));
  });
  const bestFirst = pairs.toSorted(
    (left, right) => Number(right.isExact) - Number(left.isExact) || right.releases - left.releases,
  );
  const named =
    bestFirst.find((pair) => song.releaseId !== null && pair.release.id === song.releaseId) ??
    bestFirst.find(
      (pair) => song.album !== null && isSameName(pair.release['release-group'].title, song.album),
    ) ??
    bestFirst.toSorted(
      (left, right) =>
        rankOfReleaseGroup(left.release['release-group']) -
        rankOfReleaseGroup(right.release['release-group']),
    )[0];

  return named === undefined
    ? null
    : { recordingId: named.recordingId, albumMusicBrainzId: named.release['release-group'].id };
};

export type { FoundSong };

export { findSongOnMusicBrainz };
