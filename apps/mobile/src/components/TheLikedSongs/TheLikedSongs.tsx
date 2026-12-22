import { Heart } from '@keyline-icons/react-native';
import { useThePhonesMusicPlayer } from '@ValenceMobile/hooks/useThePhonesMusicPlayer';
import { useQuery } from '@tanstack/react-query';

import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AMusicHead } from '@ValenceMobile/components/AMusicHead/AMusicHead';
import { AMusicScreen } from '@ValenceMobile/components/AMusicScreen/AMusicScreen';
import { ATrackList } from '@ValenceMobile/components/ATrackList/ATrackList';
import { ADownloadToListen } from '@ValenceMobile/components/ADownloadToListen/ADownloadToListen';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { ANothingHere } from '@ValenceMobile/components/ANothingHere/ANothingHere';
import { coverAlbumsOf } from '@ValenceClient/music/coverAlbumsOf';
import type { ScreenRows } from '@ValenceMobile/components/Screen/Screen.types';
import type { TheLikedSongsProps } from './TheLikedSongs.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

const SOURCE = { kind: 'liked' as const, id: null, name: say('common.likedSongs') };

/**
 * Every song this profile has liked, newest first, as the web's liked songs page draws them, with a
 * way to play them all or shuffled.
 *
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open an artist.
 * @param onPlaylist - Told to open a playlist made from a track's menu.
 * @param onBack - Told somebody is done with them.
 */
const TheLikedSongs = ({ onAlbum, onArtist, onPlaylist, onBack }: TheLikedSongsProps) => {
  const colours = useTheColours();
  const read = useQuery(musicQueries.liked());
  const player = useThePhonesMusicPlayer();
  const tracks = read.data ?? [];
  const covers = coverAlbumsOf(tracks);

  if (read.isPending) {
    return (
      <Screen centres onBack={onBack}>
        <ASpinner colour={colours.textMuted} />
      </Screen>
    );
  }

  return (
    <ATrackList
      tracks={tracks}
      source={SOURCE}
      onAlbum={onAlbum}
      onArtist={onArtist}
      {...(onPlaylist === undefined ? {} : { onPlaylist })}
      drawnIn={(rows: ScreenRows) => (
        <AMusicScreen
          title={say('common.likedSongs')}
          artwork={null}
          albumIds={covers}
          standIn={Heart}
          onBack={onBack}
          rows={rows}
        >
          <AMusicHead
            kind={say('common.playlist')}
            detail={sayCount('common.count.songs', tracks.length)}
            canPlay={tracks.length > 0}
            onPlay={() => {
              player.play(tracks, 0, { source: SOURCE });
            }}
            onShuffle={() => {
              player.play(tracks, Math.floor(Math.random() * tracks.length), {
                source: SOURCE,
                isShuffled: true,
              });
            }}
          >
            {tracks.length === 0 ? null : (
              <ADownloadToListen
                isRound
                kind="liked"
                id="liked"
                title={say('common.likedSongs')}
                tracks={tracks}
                toKeep={(quality) => ({ kind: 'liked', tracks, quality })}
              />
            )}
          </AMusicHead>

          {tracks.length === 0 ? (
            <ANothingHere
              of={Heart}
              title={say('phone.theLikedSongs.noLikedSongsYet')}
              detail={say('phone.theLikedSongs.songsYouLikeWillBeHere')}
            />
          ) : null}
        </AMusicScreen>
      )}
    />
  );
};

TheLikedSongs.displayName = 'TheLikedSongs';

export { TheLikedSongs };
