import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { playlistArtworkUrl } from '@ValenceClient/music/fetchPlaylists';
import { pictureOf } from '@ValenceScreens/components/ArtistShelf/ArtistShelf';
import type { MusicRecentlyPlayedItem } from '@ValenceContracts/schemas/MusicRecentlyPlayed';
import type { RecentlyPlayedEntry } from '@ValenceScreens/music/RecentlyPlayedEntry';
import { say } from '@ValenceI18n/say';

/**
 * One of the places music was played from lately, as it is listed: what it is called, the line
 * beneath, what kind of thing it is, where it opens, and the picture it is shown by — an album's
 * cover, an artist's photo, a playlist's or a mix's own picture or its first cover, and none for
 * liked songs, which are drawn by their heart.
 *
 * @param item - The place.
 * @returns How it is listed.
 */
const recentlyPlayedEntryOf = (item: MusicRecentlyPlayedItem): RecentlyPlayedEntry => {
  switch (item.kind) {
    case 'album':
      return {
        key: `album:${item.album.id}`,
        name: item.album.title,
        detail: item.album.artist.name,
        kindName: say('common.album'),
        view: { kind: 'album', id: item.album.id },
        artworkUrl: item.album.hasArtwork ? albumArtworkUrl(item.album.id) : null,
        shape: 'square',
        isLiked: false,
      };
    case 'artist':
      return {
        key: `artist:${item.artist.id}`,
        name: item.artist.name,
        detail: say('common.artist'),
        kindName: say('common.artist'),
        view: { kind: 'artist', id: item.artist.id },
        artworkUrl: pictureOf(item.artist),
        shape: 'round',
        isLiked: false,
      };
    case 'playlist': {
      const first = item.playlist.artworkAlbumIds[0];

      return {
        key: `playlist:${item.playlist.id}`,
        name: item.playlist.name,
        detail: say('common.playlist'),
        kindName: say('common.playlist'),
        view: { kind: 'playlist', id: item.playlist.id },
        artworkUrl:
          playlistArtworkUrl(item.playlist) ??
          (first === undefined ? null : albumArtworkUrl(first)),
        shape: 'square',
        isLiked: false,
      };
    }
    case 'mix': {
      const first = item.mix.coverAlbumIds[0];

      return {
        key: `mix:${item.mix.id}`,
        name: item.mix.title,
        detail: item.mix.detail,
        kindName: say('screens.mixArtwork.mix'),
        view: { kind: 'mix', id: item.mix.id },
        artworkUrl: item.mix.coverUrls[0] ?? (first === undefined ? null : albumArtworkUrl(first)),
        shape: 'square',
        isLiked: false,
      };
    }
    case 'liked':
      return {
        key: 'liked',
        name: say('common.likedSongs2'),
        detail: say('common.playlist'),
        kindName: say('common.playlist'),
        view: { kind: 'liked' },
        artworkUrl: null,
        shape: 'square',
        isLiked: true,
      };
  }
};

export { recentlyPlayedEntryOf };
