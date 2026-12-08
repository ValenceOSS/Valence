import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { notify } from '@ValenceUI/notify';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { useOpenEditorsPlaylist } from '@ValenceClient/music/useOpenEditorsPlaylist';
import { EditorsArtwork } from '@ValenceScreens/components/EditorsArtwork/EditorsArtwork';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { MusicTile } from '@ValenceScreens/components/MusicTile/MusicTile';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { say } from '@ValenceI18n/say';

/**
 * The rows of playlists the catalogues' editors are showing — Apple Music's, the season's among
 * them as the seasons turn, or Deezer's most played where Apple has none — each under its own
 * heading, each drawn by EditorsArtwork, with its main artist under it, or Valence under a chart,
 * whose card Valence draws. Opening one opens its page to look at, played from the library and
 * kept in step with the catalogue; it becomes one of this profile's playlists only once it is
 * followed there. Nothing is drawn while there are none.
 */
const EditorsShelves = () => {
  const shelves = useQuery(musicQueries.editors());
  const openFromCatalogue = useOpenEditorsPlaylist();
  const { open } = useMusicNavigation();
  const [opening, setOpening] = useState<string | null>(null);

  return (
    <>
      {(shelves.data ?? []).map((shelf, at) => (
        <MusicShelf
          key={`${shelf.title ?? ''}:${at.toString()}`}
          heading={shelf.title ?? say('screens.editorsShelves.popularPlaylists')}
          tiles={shelf.playlists.map((playlist) => ({
            key: playlist.id,
            tile: (
              <MusicTile
                title={playlist.title}
                detail={
                  playlist.chart === null
                    ? (playlist.leadArtist ?? playlist.curator ?? '')
                    : say('common.valence')
                }
                artwork={<EditorsArtwork playlist={playlist} />}
                onOpen={() => {
                  if (opening !== null) {
                    return;
                  }

                  setOpening(playlist.id);
                  void openFromCatalogue(playlist).then((playlistId) => {
                    setOpening(null);

                    if (playlistId === null) {
                      notify.say(say('error.music.thatPlaylistCouldNotBeRead'));

                      return;
                    }

                    open({ kind: 'playlist', id: playlistId });
                  });
                }}
              />
            ),
          }))}
        />
      ))}
    </>
  );
};

EditorsShelves.displayName = 'EditorsShelves';

export { EditorsShelves };
