import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { mixShelvesOf } from "@ValenceClient/music/mixShelvesOf";
import { RecentlyPlayedShelf } from "@ValenceScreens/components/RecentlyPlayedShelf/RecentlyPlayedShelf";
import { recentlyPlayedEntryOf } from "@ValenceScreens/music/recentlyPlayedEntryOf";
import { useFreshMixes } from "@ValenceClient/music/useFreshMixes";
import { useQuery } from "@tanstack/react-query";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { playlistArtworkUrl } from "@ValenceClient/music/fetchPlaylists";
import { EditorsShelves } from "@ValenceScreens/components/EditorsShelves/EditorsShelves";
import { MusicDiscoverRows } from "@ValenceScreens/components/MusicDiscoverRows/MusicDiscoverRows";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import { useMusicPreferences } from "@ValenceClient/music/useMusicPreferences";
import { StationShelf } from "@ValenceScreens/components/StationShelf/StationShelf";
import { QuickPicks } from "@ValenceScreens/components/MusicPage/components/MusicHome/components/QuickPicks/QuickPicks";
import type { QuickPick } from "@ValenceScreens/components/MusicPage/components/MusicHome/components/QuickPicks/QuickPicks.types";
import { Fragment, useState } from "react";
import type { ReactNode } from "react";
import {
  MusicNote as MusicNoteIcon,
  SlidersHorizontal as CustomiseIcon,
} from "@keyline-icons/react";
import { arrangeMusicHome } from "@ValenceClient/music/arrangeMusicHome";
import { chooseMusicHero } from "@ValenceClient/music/chooseMusicHero";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import type { MusicHero, MusicHomeSection } from "@ValenceContracts/schemas/MusicPreferences";
import { CustomiseMusicHome } from "@ValenceScreens/components/MusicPage/components/MusicHome/components/CustomiseMusicHome/CustomiseMusicHome";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { MixShelf } from "@ValenceScreens/components/MixShelf/MixShelf";
import { SeeAllButton } from "@ValenceScreens/components/SeeAllButton/SeeAllButton";
import { PlaylistShelf } from "@ValenceScreens/components/PlaylistShelf/PlaylistShelf";
import { MUSIC_LANES } from "@ValenceScreens/music/musicLanes";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { MusicFeature } from "@ValenceScreens/components/MusicPage/components/MusicHome/components/MusicFeature/MusicFeature";
import { heroSlidesOf } from "@ValenceScreens/components/MusicPage/components/MusicHome/heroSlidesOf";
import { t } from "@ValenceI18n/t";

const RECENT = 18;

const QUICK_PICKS = 12;

const QUICK_PLAYLISTS = 3;

const EYEBROWS: Record<MusicHero, () => string> = {
  newest: () => t("screens.musicHome.musicFeature.newestInYourLibrary"),
  recentlyPlayed: () => t("screens.musicHome.hero.recentlyPlayedEyebrow"),
  followedReleases: () => t("screens.musicHome.hero.followedReleasesEyebrow"),
  trending: () => t("screens.musicHome.hero.trendingEyebrow"),
  featuredMix: () => t("screens.musicHome.hero.featuredMixEyebrow"),
  off: () => "",
};

/**
 * The front of the audio section, everything somebody listens to on one page: the newest record,
 * the few things they go back to most, what Valence made for them today, their top mixes and the
 * stations built around the artists they play, what they played lately, what people everywhere are
 * listening to and what the artists in the library have just put out, the audiobooks they are partway
 * through or have not started, and the playlists they made themselves.
 *
 * Each profile lays it out its own way: which sections show and in what order, and what the head of
 * the page leads with, all chosen in Customise. Every section says in a line under its heading what
 * it holds, and whether it comes from the library or reaches beyond it. A child's profile is shown
 * no radio stations, since nothing says what is said on them.
 */
const MusicHome = () => {
  const { go } = usePlace();
  const albums = useQuery(musicQueries.albums("recent"));
  const played = useQuery(musicQueries.albums("played"));
  const recentlyPlayed = useQuery(musicQueries.recentlyPlayed());
  const watching = useQuery(profileQueries.watching());
  const playlists = useQuery(musicQueries.playlists());
  const mixes = useQuery(musicQueries.mixes());

  useFreshMixes();
  const liked = useQuery(musicQueries.liked());
  const isKids = useIsWatchingKids();
  const myRadio = useQuery({ ...radioQueries.mine(), enabled: !isKids });
  const { preferences } = useMusicPreferences();
  const [isCustomising, setIsCustomising] = useState(false);
  const hero = preferences?.hero ?? null;
  const leavesOutRequests = preferences?.heroLeavesOutRequests ?? true;
  const charted = useQuery({
    ...requestsQueries.musicChart("album", 0, preferences?.homeCountry ?? null),
    enabled: hero === "trending",
  });
  const released = useQuery({
    ...requestsQueries.musicReleases(),
    enabled: hero !== "off",
  });
  const requested = useQuery({
    ...requestsQueries.mediaRequests(),
    enabled: (hero === null || hero === "newest") && leavesOutRequests,
  });
  const popularStations = useQuery({
    ...radioQueries.search({
      order: "clickcount",
      ...(preferences === null || preferences.homeCountry === null
        ? {}
        : { country: preferences.homeCountry }),
    }),
    enabled: !isKids,
  });
  const kept = isKids ? undefined : myRadio.data;
  const popular = isKids ? undefined : popularStations.data;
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
  const heroAlbumId = pick?.kind === "album" && pick.album === null ? pick.albumId : null;
  const pickedAlbum = useQuery({
    ...musicQueries.album(heroAlbumId ?? ""),
    enabled: heroAlbumId !== null,
  });

  if (albums.isPending) {
    return (
      <div className={`flex flex-col gap-6 py-8 sm:flex-row sm:items-end ${MUSIC_LANES.page}`}>
        <Skeleton label={t("screens.musicPage.musicHome.readingYourMusic")} className="size-60" />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-14 w-2/3" />
        </div>
      </div>
    );
  }

  if (recent.length === 0 && mine.length === 0 && shared.length === 0) {
    return (
      <EmptyState
        icon={MusicNoteIcon}
        title={t("common.noMusicYet")}
        detail={t("common.onceAMusicLibraryHasBeen3")}
        size="page"
      />
    );
  }

  const picks: QuickPick[] = [
    ...((liked.data ?? []).length === 0
      ? []
      : [
          {
            key: "liked",
            label: t("common.likedSongs2"),
            to: { kind: "liked" } as const,
            artworkUrl: null,
            isLiked: true,
          },
        ]),
    ...(recentlyPlayed.data ?? []).flatMap((item) => {
      const entry = recentlyPlayedEntryOf(item);

      return entry.isLiked
        ? []
        : [
            {
              key: entry.key,
              label: entry.name,
              kind: entry.kindName,
              to: entry.view,
              artworkUrl: entry.artworkUrl,
            },
          ];
    }),
    ...mine.slice(0, QUICK_PLAYLISTS).map((playlist) => ({
      key: `playlist:${playlist.id}`,
      label: playlist.name,
      to: { kind: "playlist", id: playlist.id } as const,
      artworkUrl:
        playlistArtworkUrl(playlist) ??
        (playlist.artworkAlbumIds[0] === undefined
          ? null
          : albumArtworkUrl(playlist.artworkAlbumIds[0])),
    })),
    ...recent.map((album) => ({
      key: `album:${album.id}`,
      label: album.title,
      to: { kind: "album", id: album.id } as const,
      artworkUrl: album.hasArtwork ? albumArtworkUrl(album.id) : null,
    })),
  ]
    .filter((one, at, every) => every.findIndex((other) => other.key === one.key) === at)
    .slice(0, QUICK_PICKS);

  const ask = (asking: string) => {
    go({ asking });
  };
  const featuredAlbum =
    pick?.kind === "album" ? (pick.album ?? pickedAlbum.data?.album ?? null) : null;
  const featured =
    pick === null
      ? null
      : pick.kind === "mix"
        ? { kind: "mix" as const, mix: pick.mix, eyebrow: EYEBROWS[pick.reason]() }
        : featuredAlbum === null
          ? null
          : { kind: "album" as const, album: featuredAlbum, eyebrow: EYEBROWS[pick.reason]() };
  const slides = heroSlidesOf(featured, {
    newest: recent,
    played: played.data ?? [],
    released: (released.data?.releases ?? [])
      .filter((release) => release.isOut && release.title.standing.status !== "library")
      .map((release) => release.title),
    mixes: shelved.madeFor,
    eyebrows: {
      newest: EYEBROWS.newest(),
      recentlyPlayed: EYEBROWS.recentlyPlayed(),
      followedReleases: EYEBROWS.followedReleases(),
      featuredMix: EYEBROWS.featuredMix(),
    },
  });

  const sections: Record<MusicHomeSection, ReactNode> = {
    quickPicks: <QuickPicks picks={picks} />,
    madeForYou: (
      <MixShelf
        heading={
          watching.data === undefined || watching.data === null
            ? t("common.madeForYou")
            : t("screens.musicPage.musicHome.madeForName", { name: watching.data.name })
        }
        mixes={shelved.madeFor}
      />
    ),
    releases: <MusicDiscoverRows rows={["releases"]} onAsk={ask} />,
    trendingArtists: <MusicDiscoverRows rows={["trendingArtists"]} onAsk={ask} />,
    popularAlbums: <MusicDiscoverRows rows={["popularAlbums"]} onAsk={ask} />,
    topMixes: (
      <MixShelf heading={t("screens.musicPage.musicHome.yourTopMixes")} mixes={shelved.top} />
    ),
    recents: (
      <RecentlyPlayedShelf
        heading={t("screens.musicPage.musicHome.recents")}
        items={(recentlyPlayed.data ?? []).slice(0, RECENT)}
      />
    ),
    stations: (
      <MixShelf
        heading={t("screens.musicPage.musicHome.recommendedStations")}
        mixes={shelved.stations}
      />
    ),
    favouriteStations: (
      <StationShelf
        heading={t("screens.radio.yourFavourites")}
        stations={kept?.favourites ?? []}
        action={<SeeAllButton what={t("screens.mixArtwork.station")} view={{ kind: "radio" }} />}
      />
    ),
    recentStations: (
      <StationShelf
        heading={t("screens.radio.recentlyPlayedStations")}
        stations={kept?.recent ?? []}
      />
    ),
    popularStations: (
      <StationShelf
        heading={t("screens.radio.popularStations")}
        stations={popular ?? []}
        action={<SeeAllButton what={t("screens.mixArtwork.station")} view={{ kind: "radio" }} />}
      />
    ),
    editorsPlaylists: <EditorsShelves />,
    yourPlaylists: (
      <PlaylistShelf
        heading={t("common.yourPlaylists")}
        playlists={mine}
        action={<SeeAllButton what={t("common.playlists")} view={{ kind: "playlists" }} />}
      />
    ),
  };
  const customise = (variant: "glass" | "ghost") => (
    <Button
      variant={variant}
      size="sm"
      icon={CustomiseIcon}
      onClick={() => {
        setIsCustomising(true);
      }}
    >
      {t("screens.musicHome.customise")}
    </Button>
  );
  const { shown } = arrangeMusicHome(preferences?.order ?? [], preferences?.hidden ?? []);

  return (
    <div className="flex flex-col gap-10 pb-12">
      {slides.length === 0 ? (
        <div className={`-mb-6 flex justify-end pt-6 ${MUSIC_LANES.page}`}>
          {customise("ghost")}
        </div>
      ) : (
        <div className="flex flex-col">
          <MusicFeature slides={slides} onAsk={ask} corner={customise("glass")} />
        </div>
      )}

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

MusicHome.displayName = "MusicHome";

export { MusicHome };
