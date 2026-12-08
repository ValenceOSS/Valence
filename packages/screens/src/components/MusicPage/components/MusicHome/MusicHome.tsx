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
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import {
  MusicNote as MusicNoteIcon,
  SlidersHorizontal as CustomiseIcon,
} from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { arrangeMusicHome } from '@ValenceClient/music/arrangeMusicHome';
import { chooseMusicHero } from '@ValenceClient/music/chooseMusicHero';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import type { MusicHero, MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';
import { describeMusicHomeSection } from '@ValenceScreens/music/describeMusicHomeSection';
import { CustomiseMusicHome } from './components/CustomiseMusicHome/CustomiseMusicHome';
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

const EYEBROWS: Record<MusicHero, () => string> = {
  newest: () => say('screens.musicHome.musicFeature.newestInYourLibrary'),
  recentlyPlayed: () => say('screens.musicHome.hero.recentlyPlayedEyebrow'),
  followedReleases: () => say('screens.musicHome.hero.followedReleasesEyebrow'),
  trending: () => say('screens.musicHome.hero.trendingEyebrow'),
  featuredMix: () => say('screens.musicHome.hero.featuredMixEyebrow'),
  off: () => '',
};

/**
 * The line under a section's heading saying what it holds and where it comes from.
 *
 * @param section - The section.
 * @returns The line.
 */
const aboutOf = (section: MusicHomeSection): string => describeMusicHomeSection(section).about;

/**
 * The front of the audio section, everything somebody listens to on one page: the newest record,
 * the few things they go back to most, what Valence made for them today, their top mixes and the
 * stations built around the artists they play, what they played lately, what people everywhere are
 * listening to and what the artists in the library have just put out, the audiobooks they are partway
 * through or have not started, and the playlists they made themselves.
 *
 * Each profile lays it out its own way: which sections show and in what order, and what the head of
 * the page leads with, all chosen in Customise. Every section says in a line under its heading what
 * it holds, and whether it comes from the library or reaches beyond it.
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
  const [isCustomising, setIsCustomising] = useState(false);
  const hero = preferences?.hero ?? null;
  const leavesOutRequests = preferences?.heroLeavesOutRequests ?? true;
  const charted = useQuery({
    ...requestsQueries.musicChart('album', 0, preferences?.homeCountry ?? null),
    enabled: hero === 'trending',
  });
  const released = useQuery({
    ...requestsQueries.musicReleases(),
    enabled: hero === 'followedReleases',
  });
  const requested = useQuery({
    ...requestsQueries.mediaRequests(),
    enabled: (hero === null || hero === 'newest') && leavesOutRequests,
  });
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

  const recent = albums.data ?? [];
  const made = mixes.data ?? [];
  const shelved = mixShelvesOf(made);
  const pick = chooseMusicHero(hero, {
    newest: recent,
    played: played.data ?? [],
    charted: charted.data?.titles ?? [],
    released: (released.data?.releases ?? [])
      .filter((release) => release.isOut)
      .map((release) => release.title),
    mixes: shelved.madeFor,
    requestedIds: new Set(
      (requested.data ?? []).flatMap((request) =>
        request.mediaId === null ? [] : [request.mediaId],
      ),
    ),
    leavesOutRequests,
  });
  const heroAlbumId = pick?.kind === 'album' && pick.album === null ? pick.albumId : null;
  const pickedAlbum = useQuery({
    ...musicQueries.album(heroAlbumId ?? ''),
    enabled: heroAlbumId !== null,
  });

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

  const ask = (asking: string) => {
    go({ asking });
  };
  const featuredAlbum =
    pick?.kind === 'album' ? (pick.album ?? pickedAlbum.data?.album ?? null) : null;
  const featured =
    pick === null
      ? null
      : pick.kind === 'mix'
        ? { kind: 'mix' as const, mix: pick.mix, eyebrow: EYEBROWS[pick.reason]() }
        : featuredAlbum === null
          ? null
          : { kind: 'album' as const, album: featuredAlbum, eyebrow: EYEBROWS[pick.reason]() };

  const sections: Record<MusicHomeSection, ReactNode> = {
    quickPicks: <QuickPicks picks={picks} />,
    continueListening: hasAudiobooks ? <ContinueListening onOpen={openBook} /> : null,
    nextAudiobooks: hasAudiobooks ? (
      <AudiobookDiscoverRows
        kinds={['nextInSeries', 'upcoming']}
        onOpen={(bookId) => {
          go({ book: bookId });
        }}
      />
    ) : null,
    continuePodcasts: (
      <PodcastEpisodeShelf
        heading={say('screens.podcasts.continueThePodcasts')}
        about={aboutOf('continuePodcasts')}
        episodes={myPodcasts.data?.continuing ?? []}
      />
    ),
    madeForYou: (
      <MixShelf
        heading={
          watching.data === undefined || watching.data === null
            ? say('common.madeForYou')
            : say('screens.musicPage.musicHome.madeForName', { name: watching.data.name })
        }
        about={aboutOf('madeForYou')}
        reach={
          shelved.madeFor.some(
            (mix) => mix.ownedCount !== undefined && mix.ownedCount < mix.trackCount,
          )
            ? 'beyond'
            : 'library'
        }
        mixes={shelved.madeFor}
      />
    ),
    releases: <MusicDiscoverRows rows={['releases']} onAsk={ask} />,
    trendingArtists: <MusicDiscoverRows rows={['trendingArtists']} onAsk={ask} />,
    popularAlbums: <MusicDiscoverRows rows={['popularAlbums']} onAsk={ask} />,
    topMixes: (
      <MixShelf
        heading={say('screens.musicPage.musicHome.yourTopMixes')}
        about={aboutOf('topMixes')}
        reach="library"
        mixes={shelved.top}
      />
    ),
    recents: (
      <AlbumShelf
        heading={say('screens.musicPage.musicHome.recents')}
        about={aboutOf('recents')}
        albums={(played.data ?? []).slice(0, RECENT)}
      />
    ),
    stations: (
      <MixShelf
        heading={say('screens.musicPage.musicHome.recommendedStations')}
        about={aboutOf('stations')}
        mixes={shelved.stations}
      />
    ),
    newEpisodes: (
      <PodcastEpisodeShelf
        heading={say('common.newEpisodes')}
        about={aboutOf('newEpisodes')}
        episodes={myPodcasts.data?.newest ?? []}
      />
    ),
    podcastShows: (
      <PodcastShowShelf
        heading={say('screens.podcasts.yourShows')}
        about={aboutOf('podcastShows')}
        shows={myPodcasts.data?.shows ?? []}
        action={seeAll({ kind: 'podcasts' }, say('common.podcasts'))}
      />
    ),
    favouriteStations: (
      <StationShelf
        heading={say('screens.radio.yourFavourites')}
        about={aboutOf('favouriteStations')}
        stations={myRadio.data?.favourites ?? []}
        action={seeAll({ kind: 'radio' }, say('screens.mixArtwork.station'))}
      />
    ),
    recentStations: (
      <StationShelf
        heading={say('screens.radio.recentlyPlayedStations')}
        about={aboutOf('recentStations')}
        stations={myRadio.data?.recent ?? []}
      />
    ),
    popularStations: (
      <StationShelf
        heading={say('screens.radio.popularStations')}
        about={aboutOf('popularStations')}
        stations={popularStations.data ?? []}
        action={seeAll({ kind: 'radio' }, say('screens.mixArtwork.station'))}
      />
    ),
    audiobooksForYou: hasAudiobooks ? <AudiobooksForYou onOpen={openBook} /> : null,
    yourPlaylists: (
      <PlaylistShelf
        heading={say('common.yourPlaylists')}
        about={aboutOf('yourPlaylists')}
        playlists={mine}
        action={seeAll({ kind: 'playlists' }, 'playlists')}
      />
    ),
  };
  const { shown } = arrangeMusicHome(preferences?.order ?? [], preferences?.hidden ?? []);

  return (
    <div className="flex flex-col gap-12 pb-12">
      <div className="flex flex-col">
        <MusicFeature featured={featured} />
        <div className={`flex justify-end pt-3 ${MUSIC_LANES.page}`}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsCustomising(true);
            }}
          >
            <Icon of={CustomiseIcon} size={16} />
            {say('screens.musicHome.customise')}
          </Button>
        </div>
      </div>

      {shown.map((section) => (
        <Fragment key={section}>{sections[section]}</Fragment>
      ))}

      <CustomiseMusicHome
        isOpen={isCustomising}
        onClose={() => {
          setIsCustomising(false);
        }}
      />
    </div>
  );
};

MusicHome.displayName = 'MusicHome';

export { MusicHome };
