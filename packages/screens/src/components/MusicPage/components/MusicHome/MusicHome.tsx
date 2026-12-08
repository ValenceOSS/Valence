import { mixShelvesOf } from '@ValenceClient/music/mixShelvesOf';
import { useFreshMixes } from '@ValenceClient/music/useFreshMixes';
import { useQuery } from '@tanstack/react-query';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { playlistArtworkUrl } from '@ValenceClient/music/fetchPlaylists';
import { MusicDiscoverRows } from '@ValenceScreens/components/MusicDiscoverRows/MusicDiscoverRows';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { useMusicPreferences } from '@ValenceClient/music/useMusicPreferences';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { PodcastEpisodeShelf } from '@ValenceScreens/components/PodcastEpisodeShelf/PodcastEpisodeShelf';
import { PodcastShowShelf } from '@ValenceScreens/components/PodcastShowShelf/PodcastShowShelf';
import { StationShelf } from '@ValenceScreens/components/StationShelf/StationShelf';
import { QuickPicks } from './components/QuickPicks/QuickPicks';
import type { QuickPick } from './components/QuickPicks/QuickPicks.types';
import { MusicNote as MusicNoteIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { NothingHere } from '@ValenceUI/NothingHere';
import { Skeleton } from '@ValenceUI/Skeleton';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { AlbumShelf } from '@ValenceScreens/components/AlbumShelf/AlbumShelf';
import { MixShelf } from '@ValenceScreens/components/MixShelf/MixShelf';
import { PlaylistShelf } from '@ValenceScreens/components/PlaylistShelf/PlaylistShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { useStockedKinds } from '@ValenceClient/library/useStockedKinds';
import { AudiobooksForYou } from '@ValenceScreens/components/AudiobooksForYou/AudiobooksForYou';
import { ContinueListening } from '@ValenceScreens/components/ContinueListening/ContinueListening';
import { AudiobookDiscoverRows } from '@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows';
import type { Book } from '@ValenceContracts/schemas/Book';
import { MusicFeature } from './components/MusicFeature/MusicFeature';
import type { MusicView } from '@ValenceClient/music/musicView';
import { say } from '@ValenceI18n/say';

const RECENT = 18;

const QUICK_PICKS = 8;

const QUICK_PLAYLISTS = 3;

/**
 * The front of the audio section, everything somebody listens to on one page: the newest record,
 * the few things they go back to most, what Valence made for them today, their top mixes and the
 * stations built around the artists they play, what they played lately, what people everywhere are
 * listening to and what the artists in the library have just put out, the audiobooks they are partway
 * through or have not started, and the playlists they made themselves.
 */
const MusicHome = () => {
  const { open } = useMusicNavigation();
  const { go } = usePlace();
  const stock = useStockedKinds();
  const hasAudiobooks = stock?.audiobooks === true;
  const openBook = (book: Book) => {
    go({ book: book.id });
  };
  const albums = useQuery(musicQueries.albums('recent'));
  const played = useQuery(musicQueries.albums('played'));
  const watching = useQuery(profileQueries.watching());
  const playlists = useQuery(musicQueries.playlists());
  const mixes = useQuery(musicQueries.mixes());

  useFreshMixes();
  const liked = useQuery(musicQueries.liked());
  const myRadio = useQuery(radioQueries.mine());
  const myPodcasts = useQuery(podcastQueries.mine());
  const { preferences } = useMusicPreferences();
  const popularStations = useQuery(
    radioQueries.search({
      order: 'clickcount',
      ...(preferences === null || preferences.homeCountry === null
        ? {}
        : { country: preferences.homeCountry }),
    }),
  );
  const mine = (playlists.data ?? []).filter((playlist) => playlist.isMine);
  const shared = (playlists.data ?? []).filter((playlist) => !playlist.isMine);

  const seeAll = (view: MusicView, what: string) => (
    <Button
      variant="subtle"
      size="none"
      label={say('screens.musicPage.musicHome.seeAllWhat', { what })}
      hasTooltip={false}
      className="text-sm"
      onClick={() => {
        open(view);
      }}
    >
      {say('common.seeAll')}
    </Button>
  );

  if (albums.isPending) {
    return (
      <div className={`flex flex-col gap-6 py-8 sm:flex-row sm:items-end ${MUSIC_LANES.page}`}>
        <Skeleton label={say('screens.musicPage.musicHome.readingYourMusic')} className="size-60" />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-14 w-2/3" />
        </div>
      </div>
    );
  }

  const recent = albums.data ?? [];
  const made = mixes.data ?? [];
  const shelved = mixShelvesOf(made);

  if (recent.length === 0 && mine.length === 0 && shared.length === 0) {
    return hasAudiobooks ? (
      <div className="flex flex-col gap-12 py-8 pb-12">
        <ContinueListening onOpen={openBook} />
        <AudiobooksForYou onOpen={openBook} />
      </div>
    ) : (
      <NothingHere
        of={MusicNoteIcon}
        title={say('common.noMusicYet')}
        detail={say('common.onceAMusicLibraryHasBeen3')}
        fills
      />
    );
  }

  const picks: QuickPick[] = [
    ...((liked.data ?? []).length === 0
      ? []
      : [
          {
            key: 'liked',
            label: say('common.likedSongs2'),
            to: { kind: 'liked' } as const,
            artworkUrl: null,
            isLiked: true,
          },
        ]),
    ...mine.slice(0, QUICK_PLAYLISTS).map((playlist) => ({
      key: `playlist:${playlist.id}`,
      label: playlist.name,
      to: { kind: 'playlist', id: playlist.id } as const,
      artworkUrl:
        playlistArtworkUrl(playlist) ??
        (playlist.artworkAlbumIds[0] === undefined
          ? null
          : albumArtworkUrl(playlist.artworkAlbumIds[0])),
    })),
    ...[
      ...new Map(
        [...(played.data ?? []), ...recent].map((album) => [album.id, album] as const),
      ).values(),
    ].map((album) => ({
      key: `album:${album.id}`,
      label: album.title,
      to: { kind: 'album', id: album.id } as const,
      artworkUrl: album.hasArtwork ? albumArtworkUrl(album.id) : null,
    })),
  ].slice(0, QUICK_PICKS);

  return (
    <div className="flex flex-col gap-12 pb-12">
      <MusicFeature newest={recent[0] ?? null} />

      <QuickPicks picks={picks} />

      {hasAudiobooks ? <ContinueListening onOpen={openBook} /> : null}

      {hasAudiobooks ? (
        <AudiobookDiscoverRows
          kinds={['nextInSeries', 'upcoming']}
          onOpen={(bookId) => {
            go({ book: bookId });
          }}
        />
      ) : null}

      <PodcastEpisodeShelf
        heading={say('screens.podcasts.continueThePodcasts')}
        episodes={myPodcasts.data?.continuing ?? []}
      />

      <MixShelf
        heading={
          watching.data === undefined || watching.data === null
            ? say('common.madeForYou')
            : say('screens.musicPage.musicHome.madeForName', { name: watching.data.name })
        }
        reach={
          shelved.madeFor.some(
            (mix) => mix.ownedCount !== undefined && mix.ownedCount < mix.trackCount,
          )
            ? 'beyond'
            : 'library'
        }
        mixes={shelved.madeFor}
      />

      <MixShelf
        heading={say('screens.musicPage.musicHome.yourTopMixes')}
        reach="library"
        mixes={shelved.top}
      />

      <AlbumShelf
        heading={say('screens.musicPage.musicHome.recents')}
        albums={(played.data ?? []).slice(0, RECENT)}
      />

      <MixShelf
        heading={say('screens.musicPage.musicHome.recommendedStations')}
        mixes={shelved.stations}
      />

      <MusicDiscoverRows
        onAsk={(asking) => {
          go({ asking });
        }}
      />

      <PodcastEpisodeShelf
        heading={say('common.newEpisodes')}
        episodes={myPodcasts.data?.newest ?? []}
      />

      <PodcastShowShelf
        heading={say('screens.podcasts.yourShows')}
        shows={myPodcasts.data?.shows ?? []}
        action={seeAll({ kind: 'podcasts' }, say('common.podcasts'))}
      />

      <StationShelf
        heading={say('screens.radio.yourFavourites')}
        stations={myRadio.data?.favourites ?? []}
        action={seeAll({ kind: 'radio' }, say('screens.mixArtwork.station'))}
      />

      <StationShelf
        heading={say('screens.radio.recentlyPlayedStations')}
        stations={myRadio.data?.recent ?? []}
      />

      <StationShelf
        heading={say('screens.radio.popularStations')}
        stations={popularStations.data ?? []}
        action={seeAll({ kind: 'radio' }, say('screens.mixArtwork.station'))}
      />

      {hasAudiobooks ? <AudiobooksForYou onOpen={openBook} /> : null}

      <PlaylistShelf
        heading={say('common.yourPlaylists')}
        playlists={mine}
        action={seeAll({ kind: 'playlists' }, 'playlists')}
      />
    </div>
  );
};

MusicHome.displayName = 'MusicHome';

export { MusicHome };
