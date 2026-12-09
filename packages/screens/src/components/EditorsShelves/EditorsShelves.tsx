import { useQuery } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { EditorsArtwork } from '@ValenceScreens/components/EditorsArtwork/EditorsArtwork';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { CoverOrigin } from '@ValenceScreens/components/CoverOrigin/CoverOrigin';
import { takeOffCover } from '@ValenceScreens/music/coverFlight';
import { MusicTile } from '@ValenceScreens/components/MusicTile/MusicTile';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { say } from '@ValenceI18n/say';

/**
 * The rows of playlists the catalogues' editors are showing — Apple Music's, the season's among
 * them as the seasons turn, or Deezer's most played where Apple has none — each under its own
 * heading, each drawn by EditorsArtwork, which names it on the card itself, so nothing is written
 * under it but Valence under a chart. Opening one moves to its page at once, where it is read and then
 * played from the library and kept in step with the catalogue; it becomes one of this profile's playlists only once it is
 * followed there. Nothing is drawn while there are none.
 */
const EditorsShelves = () => {
  const shelves = useQuery(musicQueries.editors());
  const { open } = useMusicNavigation();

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
                isCaptionShown={playlist.chart !== null}
                detail={
                  playlist.chart === null
                    ? (playlist.leadArtist ?? playlist.curator ?? '')
                    : say('common.valence')
                }
                artwork={
                  <CoverOrigin name={`editors:${playlist.id}`}>
                    <EditorsArtwork playlist={playlist} />
                  </CoverOrigin>
                }
                onOpen={() => {
                  takeOffCover(`editors:${playlist.id}`, <EditorsArtwork playlist={playlist} />);
                  open({ kind: 'editors', id: playlist.id });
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
