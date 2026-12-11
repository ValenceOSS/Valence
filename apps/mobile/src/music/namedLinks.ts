import { openByName } from '@ValenceMobile/music/openByName';
import type { WaysToOpen } from '@ValenceMobile/music/openByName';

/**
 * The ways a song somebody does not have opens its artist and its album, found by their names, or
 * none where the page cannot open the page for asking for them.
 *
 * @param song - The song's artist and album, as its list names them.
 * @param ways - How to open an artist, an album and, where it may, a page for asking.
 * @returns What opens its artist and, where its list names it, its album.
 */
const namedLinks = (
  song: { artist: string; album: string | null },
  {
    onAskAbout,
    ...ways
  }: Omit<WaysToOpen, 'onAskAbout'> & { onAskAbout: WaysToOpen['onAskAbout'] | undefined },
): { onArtist?: () => void; onAlbum?: () => void } => {
  if (onAskAbout === undefined) {
    return {};
  }

  const all = { ...ways, onAskAbout };
  const { album } = song;

  return {
    onArtist: () => {
      void openByName({ kind: 'artist', artist: song.artist }, all);
    },
    ...(album === null
      ? {}
      : {
          onAlbum: () => {
            void openByName({ kind: 'album', album, artist: song.artist }, all);
          },
        }),
  };
};

export { namedLinks };
