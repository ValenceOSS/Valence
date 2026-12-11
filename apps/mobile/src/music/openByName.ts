import { Alert } from 'react-native';
import { findByName } from '@ValenceClient/music/findByName';
import type { AskedByName } from '@ValenceClient/music/findByName';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';
import { say } from '@ValenceI18n/say';

type WaysToOpen = {
  onArtist: (artistId: string) => void;
  onAlbum: (albumId: string) => void;
  onAskAbout: (kind: MediaRequestKind, id: string) => void;
};

/**
 * Opens an artist or an album known only by its name, as a playlist of songs from elsewhere names
 * them: the library's own page where the library has it, or the page for asking for it, its artist
 * with a word of why where the album is not found, and a word of that where nothing is.
 *
 * @param asked - The artist, or the album and its artist.
 * @param ways - How to open an artist, an album and a page for asking.
 */
const openByName = async (asked: AskedByName, ways: WaysToOpen): Promise<void> => {
  const name = asked.kind === 'album' ? asked.album : asked.artist;
  const found = await findByName(asked);

  if (found === null) {
    Alert.alert(say('screens.openByName.couldNotFind', { name }));

    return;
  }

  const { place } = found;

  if ('view' in place) {
    if (place.view.kind === 'artist') {
      ways.onArtist(place.view.id);
    } else {
      ways.onAlbum(place.view.id);
    }
  } else {
    ways.onAskAbout(place.ask.kind, place.ask.id);
  }

  if (found.isArtistInstead) {
    Alert.alert(say('screens.openByName.artistInstead', { album: name, artist: asked.artist }));
  }
};

export type { WaysToOpen };

export { openByName };
