import { useStockedKinds } from '@ValenceClient/library/useStockedKinds';
import {
  BookOpen,
  Heart,
  ListMusic,
  MusicNote,
  Plus,
  Podcast,
  Radio,
  Sparkles,
  User,
} from '@keyline-icons/react-native';
import { useQuery } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { StyleSheet, View } from 'react-native';
import { albumArtworkUrl, artistImageUrl } from '@ValenceClient/music/fetchMusic';
import { useAudiobookCoverShape } from '@ValenceClient/books/useAudiobookCoverShape';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { stillListening } from '@ValenceClient/books/stillListening';
import { coverAlbumsOf } from '@ValenceClient/music/coverAlbumsOf';
import { playlistArtworkUrl } from '@ValenceClient/music/fetchPlaylists';
import { mixShelvesOf } from '@ValenceClient/music/mixShelvesOf';
import { usePlayEpisode } from '@ValenceClient/podcasts/usePlayEpisode';
import { usePlayStation } from '@ValenceClient/radio/usePlayStation';
import { describeEpisode } from '@ValenceClient/podcasts/describeEpisode';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { AMusicTile } from '@ValenceMobile/components/AMusicTile/AMusicTile';
import { AQuickCard } from '@ValenceMobile/components/AQuickCard/AQuickCard';
import { AShelf } from '@ValenceMobile/components/AShelf/AShelf';
import { ANothingHere } from '@ValenceMobile/components/ANothingHere/ANothingHere';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useAskAboutAnAlbum } from '@ValenceMobile/music/useAskAboutAnAlbum';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { DiscoveredAudiobook } from '@ValenceContracts/schemas/AudiobookDiscovery';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import type { TheAudioHomeProps } from './TheAudioHome.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const RECENT = 18;

const QUICK = 8;

const BIG = 168;

const styles = StyleSheet.create({
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickOne: { width: '48.8%' },
});

/**
 * The front of the audio tab, everything somebody listens to on one page as the web's is: a grid of
 * the few things to go straight back to, then the audiobooks and episodes they are partway through,
 * the mixes made for them, their top mixes, the next books in their series and those coming out,
 * the stations built around the artists they play, what was added lately, their playlists, the
 * newest episodes of the shows they follow, their favourite stations and the playlists shared with
 * them. A kids’ profile is shown no podcast episodes or radio stations, and a profile is shown
 * audiobooks only where it has any to hear.
 *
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
 * @param onMakePlaylist - Told somebody wants to make a playlist.
 */
const TheAudioHome = ({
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
  onMakePlaylist,
}: TheAudioHomeProps) => {
  const askAboutAnAlbum = useAskAboutAnAlbum(onPlaylist);
  const colours = useTheColours();
  const playEpisode = usePlayEpisode();
  const playStation = usePlayStation();
  const albums = useQuery(musicQueries.albums('recent'));
  const hasCompilations = useServerHas('music.compilations') === true;
  const compilations = useQuery({
    ...musicQueries.albums('recent', true),
    enabled: hasCompilations,
  });
  const artists = useQuery(musicQueries.artists());
  const playlists = useQuery(musicQueries.playlists());
  const liked = useQuery(musicQueries.liked());
  const mixes = useQuery(musicQueries.mixes());
  const isKids = useIsWatchingKids();
  const stock = useStockedKinds();
  const hasBooks = stock?.audiobooks === true;
  const listening = useQuery({ ...bookQueries.listening(), enabled: hasBooks });
  const discovered = useQuery({ ...bookQueries.discover(), enabled: hasBooks });
  const podcasts = useQuery({ ...podcastQueries.mine(), enabled: !isKids });
  const radio = useQuery({ ...radioQueries.mine(), enabled: !isKids && stock?.music === true });
  const stations = isKids ? undefined : radio.data;
  const mine = (playlists.data ?? []).filter((playlist) => playlist.isMine);
  const shared = (playlists.data ?? []).filter((playlist) => !playlist.isMine);
  const recent = albums.data ?? [];
  const shelved = mixShelvesOf(mixes.data ?? []);
  const books = hasBooks ? stillListening(listening.data ?? []) : [];
  const areBooksTall = useAudiobookCoverShape(books.map(({ book }) => book)) === 'poster';
  const episodes = isKids ? [] : (podcasts.data?.continuing ?? []);
  const newest = isKids ? [] : (podcasts.data?.newest ?? []);
  const followed = (artists.data ?? []).filter((artist) => artist.isFavourite);
  const shelfOf = (kind: 'nextInSeries' | 'upcoming') =>
    hasBooks
      ? ((discovered.data?.shelves ?? []).find((shelf) => shelf.kind === kind)?.books ?? [])
      : [];

  const aPlaylist = (playlist: PlaylistSummary) => {
    const ownCover = playlistArtworkUrl(playlist);

    return (
      <AMusicTile
        key={playlist.id}
        title={playlist.name}
        detail={
          playlist.isMine || playlist.owner === null
            ? sayCount('common.count.songs', playlist.entryCount)
            : playlist.owner.name
        }
        artwork={ownCover === null ? null : onThisServer(ownCover)}
        {...(ownCover === null ? { albumIds: playlist.artworkAlbumIds } : {})}
        onPress={() => {
          onPlaylist(playlist.id);
        }}
      />
    );
  };

  const aMix = (mix: MusicMixSummary) => (
    <AMusicTile
      key={mix.id}
      side={BIG}
      title={mix.title}
      detail={mix.detail}
      artwork={mix.coverUrls[0] ?? null}
      albumIds={mix.coverAlbumIds}
      standIn={mix.kind === 'radio' || mix.kind === 'station' ? Radio : Sparkles}
      onPress={() => {
        onMix(mix.id);
      }}
    />
  );

  const aDiscoveredBook = (book: DiscoveredAudiobook) => {
    const { bookId, openLibraryId } = book;

    return (
      <AMusicTile
        key={book.key}
        title={book.title}
        detail={book.author}
        artwork={book.coverUrl}
        standIn={BookOpen}
        onPress={() => {
          if (bookId !== null) {
            onBook(bookId);
          } else if (openLibraryId !== null) {
            onAsk('book', openLibraryId.toString());
          }
        }}
      />
    );
  };

  const quick = [
    <AQuickCard
      key="liked"
      title={say('common.likedSongs')}
      artwork={null}
      albumIds={coverAlbumsOf(liked.data ?? [])}
      standIn={Heart}
      onPress={onLiked}
    />,
    ...mine.map((playlist) => {
      const ownCover = playlistArtworkUrl(playlist);

      return (
        <AQuickCard
          key={`playlist-${playlist.id}`}
          title={playlist.name}
          artwork={ownCover === null ? null : onThisServer(ownCover)}
          {...(ownCover === null ? { albumIds: playlist.artworkAlbumIds } : {})}
          standIn={ListMusic}
          onPress={() => {
            onPlaylist(playlist.id);
          }}
        />
      );
    }),
    ...followed.map((artist) => (
      <AQuickCard
        key={`artist-${artist.id}`}
        title={artist.name}
        artwork={artist.hasImage ? onThisServer(artistImageUrl(artist.id)) : null}
        isRound
        standIn={User}
        onPress={() => {
          onArtist(artist.id);
        }}
      />
    )),
    ...recent.map((album) => (
      <AQuickCard
        key={`album-${album.id}`}
        title={album.title}
        artwork={album.hasArtwork ? onThisServer(albumArtworkUrl(album.id)) : null}
        standIn={MusicNote}
        onPress={() => {
          onAlbum(album.id);
        }}
        onLongPress={() => {
          askAboutAnAlbum(album);
        }}
      />
    )),
  ].slice(0, QUICK);

  return (
    <>
      {quick.length > 0 ? (
        <View style={styles.quick}>
          {quick.map((card) => (
            <View key={card.key} style={styles.quickOne}>
              {card}
            </View>
          ))}
        </View>
      ) : null}

      {albums.isPending ? <ASpinner colour={colours.textMuted} /> : null}

      {!albums.isPending && recent.length === 0 && mine.length === 0 && shared.length === 0 ? (
        <ANothingHere
          of={MusicNote}
          title={say('common.noMusicYet')}
          detail={say('common.onceAMusicLibraryHasBeen3')}
        />
      ) : null}

      {books.length === 0 && episodes.length === 0 ? null : (
        <AShelf title={say('common.continueListening')}>
          {books.map(({ book, detail }) => (
            <AMusicTile
              key={`book-${book.id}`}
              isTall={areBooksTall}
              title={book.title}
              detail={detail}
              artwork={book.hasCover ? onThisServer(bookCoverUrl(book.id)) : null}
              standIn={BookOpen}
              onPress={() => {
                onBook(book.id);
              }}
            />
          ))}
          {episodes.map((episode) => (
            <AMusicTile
              key={`episode-${episode.key}`}
              title={episode.title}
              detail={describeEpisode(episode, true)}
              artwork={episode.artworkUrl}
              standIn={Podcast}
              onPress={() => {
                playEpisode(episode);
              }}
            />
          ))}
        </AShelf>
      )}

      {shelved.madeFor.length === 0 ? null : (
        <AShelf title={say('common.madeForYou')}>{shelved.madeFor.map(aMix)}</AShelf>
      )}

      {shelfOf('nextInSeries').length === 0 ? null : (
        <AShelf title={say('common.nextInYourSeries')}>
          {shelfOf('nextInSeries').map(aDiscoveredBook)}
        </AShelf>
      )}

      {shelved.top.length === 0 ? null : (
        <AShelf title={say('screens.musicPage.musicHome.yourTopMixes')}>
          {shelved.top.map(aMix)}
        </AShelf>
      )}

      {recent.length === 0 ? null : (
        <AShelf title={say('common.recentlyAdded')} onSeeAll={onAllAlbums}>
          {recent.slice(0, RECENT).map((album) => (
            <AMusicTile
              key={album.id}
              side={BIG}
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
          ))}
        </AShelf>
      )}

      {!hasCompilations || (compilations.data ?? []).length === 0 ? null : (
        <AShelf
          title={say('client.requests.releaseTypeNames.compilations')}
          {...(onAllCompilations === undefined ? {} : { onSeeAll: onAllCompilations })}
        >
          {(compilations.data ?? []).slice(0, RECENT).map((album) => (
            <AMusicTile
              key={album.id}
              side={BIG}
              title={album.title}
              artwork={album.hasArtwork ? onThisServer(albumArtworkUrl(album.id)) : null}
              onPress={() => {
                onAlbum(album.id);
              }}
              onLongPress={() => {
                askAboutAnAlbum(album);
              }}
            />
          ))}
        </AShelf>
      )}

      {shelved.stations.length === 0 ? null : (
        <AShelf title={say('screens.musicPage.musicHome.recommendedStations')}>
          {shelved.stations.map(aMix)}
        </AShelf>
      )}

      <AShelf title={say('common.yourPlaylists')}>
        <AMusicTile
          title={say('common.likedSongs')}
          detail={sayCount('common.count.songs', (liked.data ?? []).length)}
          artwork={null}
          albumIds={coverAlbumsOf(liked.data ?? [])}
          onPress={onLiked}
        />
        {mine.map(aPlaylist)}
        <AMusicTile
          title={say('common.newPlaylist')}
          artwork={null}
          standIn={Plus}
          onPress={onMakePlaylist}
        />
      </AShelf>

      {newest.length === 0 ? null : (
        <AShelf title={say('common.newEpisodes')}>
          {newest.map((episode) => (
            <AMusicTile
              key={episode.key}
              title={episode.title}
              detail={episode.showTitle}
              artwork={episode.artworkUrl}
              standIn={Podcast}
              onPress={() => {
                playEpisode(episode);
              }}
              onLongPress={() => {
                onPodcast(episode.showKey);
              }}
            />
          ))}
        </AShelf>
      )}

      {shelfOf('upcoming').length === 0 ? null : (
        <AShelf title={say('server.catalogue.discoverShelves.comingSoon')}>
          {shelfOf('upcoming').map(aDiscoveredBook)}
        </AShelf>
      )}

      {(stations?.favourites ?? []).length === 0 ? null : (
        <AShelf title={say('common.yourStations')}>
          {(stations?.favourites ?? []).map((station) => (
            <AMusicTile
              key={station.key}
              title={station.name}
              detail={station.tags[0] ?? null}
              artwork={station.logoUrl}
              standIn={Radio}
              onPress={() => {
                playStation(station);
              }}
            />
          ))}
        </AShelf>
      )}

      {shared.length === 0 ? null : (
        <AShelf title={say('common.sharedWithYou')}>{shared.map(aPlaylist)}</AShelf>
      )}
    </>
  );
};

TheAudioHome.displayName = 'TheAudioHome';

export { TheAudioHome };
