import { Alert } from 'react-native';
import { askForSong } from '@ValenceClient/requests/askForSong';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import { say } from '@ValenceI18n/say';

/**
 * Asks for one song on its own and says how it went: that it was requested, why it was refused, or
 * that it cannot be found on its own — offering its album, where there is somewhere to look for one.
 *
 * @param song - The song.
 * @param albumMusicBrainzId - The album it is on, where that is known.
 * @param onRequested - Told once it was requested.
 * @param onAlbum - Looks for its album instead, where that may be offered.
 */
const requestSongAlone = async (
  song: PlaylistMissingSong,
  albumMusicBrainzId: string | undefined,
  onRequested: () => void,
  onAlbum?: () => void,
): Promise<void> => {
  const outcome = await askForSong(song, albumMusicBrainzId);

  if (outcome.kind === 'asked') {
    onRequested();
    Alert.alert(
      say('common.titleIsRequested', { title: song.title }),
      say('common.youCanFollowItUnderSearch'),
    );

    return;
  }

  if (outcome.kind === 'refused') {
    Alert.alert(outcome.message);

    return;
  }

  Alert.alert(
    say('error.server.thatSongCannotBeFoundOnItsOwn'),
    undefined,
    onAlbum === undefined
      ? undefined
      : [
          { text: say('common.requestItsAlbum'), onPress: onAlbum },
          { text: say('common.cancel'), style: 'cancel' },
        ],
  );
};

export { requestSongAlone };
