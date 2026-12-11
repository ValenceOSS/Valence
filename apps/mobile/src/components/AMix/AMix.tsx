import { showActionSheet } from '@ValenceMobile/platform/showActionSheet';
import { Sparkles } from '@keyline-icons/react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import { requestTheSongOf } from '@ValenceNative/requests/requestTheSongOf';
import { useMayRequestSongs } from '@ValenceClient/requests/useMayRequestSongs';
import { useStopsPreviewsOnLeaving } from '@ValenceClient/music/useStopsPreviewsOnLeaving';
import { namedLinks } from '@ValenceMobile/music/namedLinks';
import type { ATrackListMissingSong } from '@ValenceMobile/components/ATrackList/ATrackList.types';

import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AMusicHead } from '@ValenceMobile/components/AMusicHead/AMusicHead';
import { AMusicScreen } from '@ValenceMobile/components/AMusicScreen/AMusicScreen';
import { ANothingHere } from '@ValenceMobile/components/ANothingHere/ANothingHere';
import { ATrackList } from '@ValenceMobile/components/ATrackList/ATrackList';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { thePhonesMusicPlayer } from '@ValenceMobile/music/thePhonesMusicPlayer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { ScreenRows } from '@ValenceMobile/components/Screen/Screen.types';
import type { AMixProps } from './AMix.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

/**
 * One of the mixes Valence makes for a profile, as the liked songs are drawn: its cover of the
 * albums in it, what it is, made by Valence, and its songs to play in order or shuffled — with the
 * songs it holds that the library does not have yet in their places, muted, each asking for its album
 * when pressed by somebody who may.
 *
 * @param mixId - Which mix.
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open an artist.
 * @param onAskAbout - Told to open the page for asking for something, where it may.
 * @param onPlaylist - Told to open a playlist a song was added to.
 * @param onBack - Told to go back.
 */
const AMix = ({ mixId, onAlbum, onArtist, onAskAbout, onPlaylist, onBack }: AMixProps) => {
  const colours = useTheColours();
  const cache = useQueryClient();
  const mayRequestMusic = useMayRequestMusic();
  const maySongs = useMayRequestSongs();
  const read = useQuery(musicQueries.mix(mixId));

  useStopsPreviewsOnLeaving();
  const player = thePhonesMusicPlayer();
  const mix = read.data;
  const tracks = mix?.tracks ?? [];
  const covers = mix?.coverAlbumIds ?? [];

  if (read.isPending) {
    return (
      <Screen centres onBack={onBack}>
        <ASpinner colour={colours.textMuted} />
      </Screen>
    );
  }

  if (mix === undefined) {
    return (
      <Screen centres onBack={onBack}>
        <ANothingHere of={Sparkles} title={say('error.music.thereIsNoSuchMixToday')} />
      </Screen>
    );
  }

  const source = { kind: 'tracks' as const, id: mix.id, name: mix.title, isMix: true };
  const missing: ATrackListMissingSong[] = mix.suggested.map((song, at) => ({
    key: `suggested-${at.toString()}`,
    before: song.before,
    title: song.title,
    artist: song.artist,
    coverUrl: song.coverUrl,
    previewUrl: song.previewUrl ?? null,
    ...namedLinks(song, { onArtist, onAlbum, onAskAbout }),
    ...(mayRequestMusic
      ? {
          asksForTheSong: maySongs,
          onChoose: () => {
            requestTheSongOf(
              { title: song.title, artist: song.artist, album: song.album, releaseId: null },
              maySongs,
              showActionSheet,
              () => {
                void cache.invalidateQueries({ queryKey: requestsQueries.key });
              },
            );
          },
        }
      : {}),
  }));

  return (
    <ATrackList
      tracks={tracks}
      source={source}
      onAlbum={onAlbum}
      onArtist={onArtist}
      {...(onPlaylist === undefined ? {} : { onPlaylist })}
      missing={missing}
      drawnIn={(rows: ScreenRows) => (
        <AMusicScreen
          title={mix.title}
          artwork={null}
          albumIds={covers}
          standIn={Sparkles}
          onBack={onBack}
          rows={rows}
        >
          <AMusicHead
            kind={say('common.mixByValence')}
            detail={[
              mix.detail,
              sayCount('common.count.songs', tracks.length),
              ...(missing.length === 0
                ? []
                : [sayCount('common.count.songsNotInYourLibrary', missing.length)]),
            ].join(' · ')}
            canPlay={tracks.length > 0}
            onPlay={() => {
              player.play(tracks, 0, { source });
            }}
            onShuffle={() => {
              player.play(tracks, Math.floor(Math.random() * tracks.length), {
                source,
                isShuffled: true,
              });
            }}
          />
        </AMusicScreen>
      )}
    />
  );
};

AMix.displayName = 'AMix';

export { AMix };
