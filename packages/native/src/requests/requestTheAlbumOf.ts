import { Alert } from 'react-native';
import { searchAskable } from '@ValenceClient/requests/fetchAskable';
import { albumsByTheArtist } from '@ValenceClient/requests/albumsByTheArtist';
import { albumNamed } from '@ValenceClient/requests/albumNamed';
import { askForMedia } from '@ValenceClient/requests/fetchMediaRequests';
import { describeStanding } from '@ValenceClient/requests/describeStanding';
import { whySearchFailed } from '@ValenceClient/query/whySearchFailed';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { ChooseOne } from '@ValenceNative/requests/ChooseOne';
import { t } from '@ValenceI18n/t';

const MOST_OFFERED = 6;

/**
 * Finds the album a missing song is on among the catalogue's albums credited to its artist, and
 * requests it: straight away where one is the album the song is known to be on, since choosing
 * Whole album already said so, and otherwise offered to choose from with where each stands.
 *
 * @param song - The song.
 * @param choose - Offers the albums, as the device offers a choice.
 * @param onRequested - Told once an album was requested, so what shows requests can be read again.
 */
const requestTheAlbumOf = async (
  song: PlaylistMissingSong,
  choose: ChooseOne,
  onRequested: () => void,
): Promise<void> => {
  let searched: CatalogueTitle[];

  try {
    searched = await searchAskable(`${song.artist} ${song.album ?? song.title}`, 'album');
  } catch (error) {
    Alert.alert(whySearchFailed(error instanceof Error ? error : null));

    return;
  }

  const found = albumsByTheArtist(searched, song.artist)
    .filter((album) => album.standing.status !== 'library')
    .slice(0, MOST_OFFERED);

  if (found.length === 0) {
    Alert.alert(t('common.noAlbumWasFoundForIt'));

    return;
  }

  const ask = (album: CatalogueTitle) => {
    void askForMedia({
      kind: 'album',
      musicBrainzId: album.id,
      seasons: null,
      isPickedByHand: false,
    }).then(({ value, refusal }) => {
      if (value === null) {
        Alert.alert(refusal?.message ?? t('common.thatCouldNotBeRequested'));

        return;
      }

      onRequested();
      Alert.alert(
        t('common.titleIsRequested', { title: album.title }),
        t('common.youCanFollowItUnderSearch'),
      );
    });
  };
  const named = song.album === null ? null : albumNamed(found, song.album);

  if (named !== null) {
    ask(named);

    return;
  }

  choose(
    {
      title: t('common.requestItsAlbum'),
      message: t('common.titleByArtistIsNotInYourLibrary', {
        title: song.title,
        artist: song.artist,
      }),
      options: [
        ...found.map((album) =>
          [album.title, album.subtitle, describeStanding(album.standing)?.label ?? null]
            .filter((part) => part !== null)
            .join(' · '),
        ),
        t('common.cancel'),
      ],
      cancelButtonIndex: found.length,
    },
    (picked) => {
      const album = found[picked];

      if (album !== undefined) {
        ask(album);
      }
    },
  );
};

export { requestTheAlbumOf };
