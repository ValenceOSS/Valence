import { showActionSheet } from '@ValenceMobile/platform/showActionSheet';
import { requestSongAlone } from '@ValenceMobile/music/requestSongAlone';
import { requestTheAlbumOf } from '@ValenceMobile/music/requestTheAlbumOf';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import { say } from '@ValenceI18n/say';

/**
 * Requests a song not in the library, as the web's dialog for it does: where the server can fetch a
 * song on its own, a sheet offers the song first and its whole album second, and a song that cannot
 * be found on its own is said so and its album offered instead; otherwise its album is looked for
 * straight away.
 *
 * @param song - The song.
 * @param maySongs - Whether the server can fetch a song on its own.
 * @param onRequested - Told once the song or an album was requested.
 */
const requestTheSongOf = (
  song: PlaylistMissingSong,
  maySongs: boolean,
  onRequested: () => void,
): void => {
  const lookForTheAlbum = () => {
    void requestTheAlbumOf(song, onRequested);
  };

  if (!maySongs) {
    lookForTheAlbum();

    return;
  }

  showActionSheet(
    {
      title: say('common.requestThisSong'),
      message: say('common.titleByArtistIsMissing', { title: song.title, artist: song.artist }),
      options: [say('common.thisSong'), say('common.wholeAlbum'), say('common.cancel')],
      cancelButtonIndex: 2,
    },
    (picked) => {
      if (picked === 0) {
        void requestSongAlone(song, undefined, onRequested, lookForTheAlbum);
      } else if (picked === 1) {
        lookForTheAlbum();
      }
    },
  );
};

export { requestTheSongOf };
