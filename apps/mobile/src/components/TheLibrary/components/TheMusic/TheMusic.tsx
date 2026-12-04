import { ListMusic, Plus, User } from '@keyline-icons/react-native';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { albumArtworkUrl, artistImageUrl } from '@ValenceClient/music/fetchMusic';
import { coverAlbumsOf } from '@ValenceClient/music/coverAlbumsOf';
import { playlistArtworkUrl } from '@ValenceClient/music/fetchPlaylists';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AFilterChips } from '@ValenceMobile/components/AFilterChips/AFilterChips';
import { AMusicTile } from '@ValenceMobile/components/AMusicTile/AMusicTile';
import { APlaylistDetails } from '@ValenceMobile/components/APlaylistDetails/APlaylistDetails';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { SCREEN_EDGE } from '@ValenceMobile/components/Screen/SCREEN_EDGE';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { TheAudioHome } from '@ValenceMobile/components/TheLibrary/components/TheMusic/components/TheAudioHome/TheAudioHome';
import { TheSongs } from '@ValenceMobile/components/TheLibrary/components/TheMusic/components/TheSongs/TheSongs';
import { useAudiobooksPart } from '@ValenceMobile/components/TheLibrary/components/TheMusic/useAudiobooksPart';
import { usePodcastsPart } from '@ValenceMobile/components/TheLibrary/components/TheMusic/usePodcastsPart';
import { useRadioPart } from '@ValenceMobile/components/TheLibrary/components/TheMusic/useRadioPart';
import { useAskAboutAnAlbum } from '@ValenceMobile/music/useAskAboutAnAlbum';
import { tileRowsOf } from '@ValenceMobile/music/tileRowsOf';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { PartOfAudio } from '@ValenceMobile/music/PartOfAudio';
import type { TheMusicProps } from './TheMusic.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const SECTIONS = [
  'home',
  'songs',
  'albums',
  'artists',
  'playlists',
  'podcasts',
  'radio',
  'audiobooks',
] as const;

type Section = (typeof SECTIONS)[number];

const styles = StyleSheet.create({
  above: { gap: 24, paddingBottom: 16 },
  chips: { marginHorizontal: -SCREEN_EDGE },
});

/**
 * The audio tab, laid out as the web's audio section is: a row of chips along the top to move
 * between its parts — the front page of everything somebody listens to, every song, every album,
 * every artist, the playlists, podcasts, radio and audiobooks — each drawn beneath the chips in
 * place. A part's long grid of albums, artists, shows, stations or books is laid out two to a row
 * and drawn only as it comes near the screen, as every song is, so the tab stays quick however much
 * is in the library; and a part reads nothing until it is chosen.
 *
 * @param header - What sits above it, which the library draws.
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open an artist.
 * @param onPlaylist - Told to open a playlist.
 * @param onLiked - Told to open the songs this profile has liked.
 * @param onMix - Told to open a mix Valence made.
 * @param onBook - Told to open an audiobook.
 * @param onPodcast - Told to open a podcast.
 * @param onAsk - Told to ask for an album or a book the library does not have.
 * @param onAllAlbums - Told somebody wants every album, not only the latest.
 * @param onAllCompilations - Told somebody wants every compilation, not only the latest.
 * @param onScrolled - Told whether it has been scrolled from its top.
 */
const TheMusic = ({
  header,
  onAlbum,
  onArtist,
  onPlaylist,
  onLiked,
  onMix,
  onBook,
  onPodcast,
  onAsk,
  onAllAlbums,
  onAllCompilations,
  onScrolled,
}: TheMusicProps) => {
  const askAboutAnAlbum = useAskAboutAnAlbum(onPlaylist);
  const colours = useTheColours();
  const cache = useQueryClient();
  const { width } = useWindowDimensions();
  const [isMaking, setIsMaking] = useState(false);
  const [section, setSection] = useState<Section>('home');
  const albums = useQuery({ ...musicQueries.albums('title'), enabled: section === 'albums' });
  const artists = useQuery({ ...musicQueries.artists(), enabled: section === 'artists' });
  const playlists = useQuery({ ...musicQueries.playlists(), enabled: section === 'playlists' });
  const liked = useQuery({ ...musicQueries.liked(), enabled: section === 'playlists' });
  const podcasts = usePodcastsPart(onPodcast, section === 'podcasts');
  const radio = useRadioPart(section === 'radio');
  const audiobooks = useAudiobooksPart(onBook, onAsk, section === 'audiobooks');
  const names: Record<Section, string> = {
    home: say('common.home'),
    songs: say('common.songs2'),
    albums: say('common.albums'),
    artists: say('common.artists'),
    playlists: say('common.playlists'),
    podcasts: say('common.podcasts'),
    radio: say('screens.mixArtwork.station'),
    audiobooks: say('screens.adminArea.cataloguePanel.audiobooks'),
  };
  const makePlaylist = () => {
    setIsMaking(true);
  };

  const top = (
    <>
      {header}
      <View style={styles.chips}>
        <AFilterChips
          label={say('phone.audio.partsOfTheAudioTab')}
          chips={SECTIONS.map((one) => ({ id: one, label: names[one] }))}
          value={section}
          onSelect={(chosen) => {
            setSection(SECTIONS.find((one) => one === chosen) ?? 'home');
          }}
        />
      </View>
    </>
  );

  if (section === 'songs') {
    return (
      <TheSongs
        header={top}
        onAlbum={onAlbum}
        onArtist={onArtist}
        onPlaylist={onPlaylist}
        {...(onScrolled === undefined ? {} : { onScrolled })}
      />
    );
  }

  const waiting = (isPending: boolean) =>
    isPending ? <ASpinner colour={colours.textMuted} /> : null;

  const part: PartOfAudio =
    section === 'podcasts'
      ? podcasts
      : section === 'radio'
        ? radio
        : section === 'audiobooks'
          ? audiobooks
          : section === 'albums'
            ? {
                above: waiting(albums.isPending),
                tiles: (albums.data ?? []).map((album) => ({
                  key: album.id,
                  draw: (side) => (
                    <AMusicTile
                      side={side}
                      title={album.title}
                      detail={album.artist.name}
                      artwork={album.hasArtwork ? onThisServer(albumArtworkUrl(album.id)) : null}
                      onPress={() => {
                        onAlbum(album.id);
                      }}
                      onLongPress={() => {
                        askAboutAnAlbum(album);
                      }}
                    />
                  ),
                })),
              }
            : section === 'artists'
              ? {
                  above: waiting(artists.isPending),
                  tiles: (artists.data ?? []).map((artist) => ({
                    key: artist.id,
                    draw: (side) => (
                      <AMusicTile
                        side={side}
                        title={artist.name}
                        artwork={artist.hasImage ? onThisServer(artistImageUrl(artist.id)) : null}
                        isRound
                        standIn={User}
                        onPress={() => {
                          onArtist(artist.id);
                        }}
                      />
                    ),
                  })),
                }
              : section === 'playlists'
                ? {
                    above: waiting(playlists.isPending),
                    tiles: [
                      {
                        key: 'liked',
                        draw: (side) => (
                          <AMusicTile
                            side={side}
                            title={say('common.likedSongs')}
                            detail={sayCount('common.count.songs', (liked.data ?? []).length)}
                            artwork={null}
                            albumIds={coverAlbumsOf(liked.data ?? [])}
                            onPress={onLiked}
                          />
                        ),
                      },
                      ...(playlists.data ?? []).map((playlist) => {
                        const ownCover = playlistArtworkUrl(playlist);

                        return {
                          key: playlist.id,
                          draw: (side: number) => (
                            <AMusicTile
                              side={side}
                              title={playlist.name}
                              detail={
                                playlist.isMine || playlist.owner === null
                                  ? sayCount('common.count.songs', playlist.entryCount)
                                  : playlist.owner.name
                              }
                              artwork={ownCover === null ? null : onThisServer(ownCover)}
                              {...(ownCover === null ? { albumIds: playlist.artworkAlbumIds } : {})}
                              standIn={ListMusic}
                              onPress={() => {
                                onPlaylist(playlist.id);
                              }}
                            />
                          ),
                        };
                      }),
                      {
                        key: 'new',
                        draw: (side) => (
                          <AMusicTile
                            side={side}
                            title={say('common.newPlaylist')}
                            artwork={null}
                            standIn={Plus}
                            onPress={makePlaylist}
                          />
                        ),
                      },
                    ],
                  }
                : {
                    above: (
                      <TheAudioHome
                        onAlbum={onAlbum}
                        onArtist={onArtist}
                        onPlaylist={onPlaylist}
                        onLiked={onLiked}
                        onMix={onMix}
                        onBook={onBook}
                        onPodcast={onPodcast}
                        onAsk={onAsk}
                        onAllAlbums={onAllAlbums}
                        {...(onAllCompilations === undefined ? {} : { onAllCompilations })}
                        onMakePlaylist={makePlaylist}
                      />
                    ),
                    tiles: [],
                  };

  return (
    <Screen
      scrolls
      isSeeThrough
      {...(onScrolled === undefined ? {} : { onScrolled })}
      rows={tileRowsOf(part.tiles, width - SCREEN_EDGE * 2)}
      afterRows={
        <>
          {part.below}
          <APlaylistDetails
            isOpen={isMaking}
            editing={null}
            onClose={() => {
              setIsMaking(false);
            }}
            onDone={(playlistId) => {
              setIsMaking(false);
              void cache.invalidateQueries({ queryKey: musicQueries.key });
              onPlaylist(playlistId);
            }}
          />
        </>
      }
    >
      {top}
      <View key={section} style={styles.above}>
        {part.above}
      </View>
    </Screen>
  );
};

TheMusic.displayName = 'TheMusic';

export { TheMusic };
