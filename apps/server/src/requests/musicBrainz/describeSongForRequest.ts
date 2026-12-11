import { MusicBrainzIdSchema } from '@ValenceContracts/schemas/MediaRequest';
import { reduceTitle } from '@ValenceCore/releases/reduceTitle';
import { discOfTrack } from '@ValenceServer/requests/musicBrainz/discOfTrack';
import { describeAlbumForRequest } from '@ValenceServer/requests/musicBrainz/describeAlbumForRequest';
import { findSongOnMusicBrainz } from '@ValenceServer/requests/musicBrainz/findSongOnMusicBrainz';
import type { RequestCatalogue, SongFacts } from '@ValenceContracts/schemas/MediaRequest';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

type SongAsked = {
  musicBrainzId?: string | null | undefined;
  albumMusicBrainzId?: string | null | undefined;
  named?: PlaylistMissingSong | null | undefined;
  song?: Pick<SongFacts, 'albumMusicBrainzId'> | null | undefined;
};

/**
 * What MusicBrainz knows of a song that a request for it needs: the song's own title, and its album
 * to search for it by and file it under. The song is found by its recording and album where those
 * are known — as they are of a song already asked for — by its title on that album where only the
 * album is, and by its title and artist where another service named it. Its place and disc are
 * where the album's standard edition has it, and no disc is given on an album of one.
 *
 * @param web - The way out to the web, paced as MusicBrainz asks.
 * @param asked - The song, by whichever of those was asked with.
 * @param readAlbum - How its album is read, tracks and all, so a caller can keep albums read.
 * @returns What a request keeps of it, or null where MusicBrainz cannot find it on an album or cannot
 *   be asked.
 */
const describeSongForRequest = async (
  web: MusicWeb,
  asked: SongAsked,
  readAlbum: (musicBrainzId: string) => Promise<RequestCatalogue | null> = (musicBrainzId) =>
    describeAlbumForRequest(web, musicBrainzId, true),
): Promise<RequestCatalogue | null> => {
  const albumMusicBrainzId = asked.albumMusicBrainzId ?? asked.song?.albumMusicBrainzId ?? null;
  const found =
    albumMusicBrainzId !== null
      ? { recordingId: asked.musicBrainzId ?? null, albumMusicBrainzId }
      : asked.named === undefined || asked.named === null
        ? null
        : await findSongOnMusicBrainz(web, asked.named);

  if (found === null) {
    return null;
  }

  const album = await readAlbum(found.albumMusicBrainzId);
  const tracks = album?.albums[0]?.tracks ?? [];
  const title = asked.named?.title;
  const byRecording = tracks.findIndex(
    (one) => found.recordingId !== null && one.recordingId === found.recordingId,
  );
  const at =
    byRecording === -1
      ? tracks.findIndex(
          (one) => title !== undefined && reduceTitle(one.title) === reduceTitle(title),
        )
      : byRecording;
  const track = tracks[at];
  const recordingId = MusicBrainzIdSchema.safeParse(track?.recordingId ?? found.recordingId);

  return album === null || track === undefined || !recordingId.success
    ? null
    : {
        ...album,
        title: track.title,
        song: {
          recordingId: recordingId.data,
          albumMusicBrainzId: found.albumMusicBrainzId,
          album: album.title,
          place: track.place ?? null,
          disc: discOfTrack(tracks, at),
        },
      };
};

export type { SongAsked };

export { describeSongForRequest };
