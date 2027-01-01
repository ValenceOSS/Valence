import { useStockedKinds } from "@ValenceClient/library/useStockedKinds";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { usePlaylistTree } from "@ValenceClient/music/usePlaylistTree";
import { findPlaylistFolder } from "@ValenceClient/music/findPlaylistFolder";
import { folderItem } from "@ValenceTv/music/folderItem";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { stillListening } from "@ValenceClient/books/stillListening";
import { useEveryBook } from "@ValenceClient/books/useEveryBook";
import { isToHear } from "@ValenceClient/books/isToHear";
import { mixShelvesOf } from "@ValenceClient/music/mixShelvesOf";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { usePlayEpisode } from "@ValenceClient/podcasts/usePlayEpisode";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { usePlayStation } from "@ValenceClient/radio/usePlayStation";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { podcastQueries } from "@ValenceClient/query/podcastQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import { MusicShelf } from "@ValenceTv/components/MusicShelf/MusicShelf";
import { MusicShortcut } from "@ValenceTv/components/MusicShortcut/MusicShortcut";
import { MusicTile } from "@ValenceTv/components/MusicTile/MusicTile";
import { SectionRow } from "@ValenceTv/components/SectionRow/SectionRow";
import { TrackRow } from "@ValenceTv/components/TrackRow/TrackRow";
import { useTheScreen } from "@ValenceTv/platform/useTheScreen";
import { useRoomToFill } from "@ValenceTv/layout/useRoomToFill";
import { LIKED_SONGS } from "@ValenceTv/music/LIKED_SONGS";
import { albumItem } from "@ValenceTv/music/albumItem";
import { albumsYouMightLike } from "@ValenceTv/music/albumsYouMightLike";
import { artistItem } from "@ValenceTv/music/artistItem";
import { bookItem } from "@ValenceTv/music/bookItem";
import { episodeItem } from "@ValenceTv/music/episodeItem";
import { mixItem } from "@ValenceTv/music/mixItem";
import { playlistItem } from "@ValenceTv/music/playlistItem";
import { podcastItem } from "@ValenceTv/music/podcastItem";
import { stationItem } from "@ValenceTv/music/stationItem";
import { topArtistsOf } from "@ValenceTv/music/topArtistsOf";
import { useHandOff } from "@ValenceTv/navigation/useHandOff";
import { useMenuButton } from "@ValenceTv/navigation/useMenuButton";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { rowsRememberTheirPlace } from "@ValenceTv/focus/rowsRememberTheirPlace";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { MusicItem } from "@ValenceTv/music/MusicItem";
import type { SongsWanted } from "@ValenceClient/music/SongsWanted";
import type { MusicTrack } from "@ValenceContracts/schemas/Music";
import type { MusicProps } from "@ValenceTv/screens/Music/Music.types";
import { t } from "@ValenceI18n/t";

const ACROSS = 4;

const GRID_ACROSS = 6;

const SHORTCUTS = ACROSS * 2;

const RECENT = 18;

const RESTS_AFTER_MS = 400;

const HERO = 250;

const NOTHING: readonly never[] = [];

const SECTIONS = [
  "home",
  "songs",
  "albums",
  "artists",
  "playlists",
  "podcasts",
  "radio",
  "audiobooks",
] as const;

type Section = (typeof SECTIONS)[number];

type Shelf = { title: string; items: readonly MusicItem[] };

const EVERY_SONG: SongsWanted = {
  sort: "title",
  order: "asc",
  q: "",
  genre: null,
  isLiked: false,
  quality: null,
};

const SONGS = { kind: "tracks", id: null, name: t("common.songs2") } as const;

/**
 * Leaves out a second way to the same album, artist or playlist, keeping the first.
 *
 * @param items - What to sift.
 * @returns Each of them once.
 */
const eachOnce = (items: readonly MusicItem[]): MusicItem[] => {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = `${item.kind}:${item.id}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
};

/**
 * Cuts tiles into rows of a grid.
 *
 * @param items - The tiles.
 * @returns The rows.
 */
const rowsOf = (items: readonly MusicItem[]): MusicItem[][] =>
  Array.from({ length: Math.ceil(items.length / GRID_ACROSS) }, (_, at) =>
    items.slice(at * GRID_ACROSS, at * GRID_ACROSS + GRID_ACROSS),
  );

/**
 * The audio section, laid out as the television's music apps lay theirs out and as the web and the
 * phone fill theirs: the name of whatever the remote is on, large, over its picture, then a row of
 * its parts — the front page of everything somebody listens to, every song, every album, every
 * artist, the playlists, podcasts, radio and audiobooks.
 *
 * The front page is a grid of ways straight back to what is played most, then shelves of the
 * audiobooks and episodes somebody is partway through, what Valence made for them today, the next
 * books in their series, stations built around the artists they play, what they played lately, their
 * top artists, albums they might like, mixes of their genres and decades, what was added lately,
 * their playlists, their compilations, the newest episodes of the shows they follow, the books coming out and the
 * stations they keep. Each other part is a list drawn only as it comes near the screen — every song
 * read a page at a time as it is scrolled — under shelves where it has them, and reads nothing until
 * it is chosen. A kids’ profile has no podcasts or radio anywhere on it; radio is there only for a
 * profile that may hear music, and audiobooks only for one with any to hear.
 *
 * The page is lit by the picture of whatever the remote rests on, once it has rested there a moment
 * rather than at every step.
 *
 * @param onOpen - Told which album, artist, playlist, mix, show, episode, station or book was chosen.
 * @param onOpenBook - Told to open an audiobook.
 * @param onOpenPodcast - Told to open a podcast.
 * @param onPlayed - Told once a song has started playing, to show it.
 * @param onFeature - Told which picture lights the page.
 * @param upTo - The tab this page belongs under, which pressing up from its parts goes to.
 */
const MusicPage = ({
  onOpen,
  onOpenBook,
  onOpenPodcast,
  onPlayed,
  onFeature,
  upTo,
}: MusicProps) => {
  const isKids = useIsWatchingKids();
  const [chosenSection, setSection] = useState<Section>("home");
  const stock = useStockedKinds();
  const isOffered = (one: Section) =>
    (one !== "podcasts" || !isKids) &&
    (one !== "radio" || (!isKids && (stock === null || stock.music))) &&
    (one !== "audiobooks" || stock?.audiobooks === true);
  const section = isOffered(chosenSection) ? chosenSection : "home";
  const isHome = section === "home";
  const albums = useQuery(musicQueries.albums("recent"));
  const everyAlbum = useQuery({ ...musicQueries.albums("title"), enabled: section === "albums" });
  const played = useQuery(musicQueries.albums("played"));
  const artists = useQuery(musicQueries.artists());
  const hasCompilations = useServerHas("music.compilations") === true;
  const compilations = useQuery({
    ...musicQueries.albums("recent", true),
    enabled: hasCompilations,
  });
  const playlists = useQuery(musicQueries.playlists());
  const filed = usePlaylistTree();
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [landOn, setLandOn] = useState<string | null>(null);
  const enterFolder = useCallback((folderId: string) => {
    setOpenFolderId(folderId);
    setLandOn(`folder:back:${folderId}`);
  }, []);
  const leaveFolder = useCallback(
    (folderId: string) => {
      setOpenFolderId(findPlaylistFolder(filed.tree.folders, folderId)?.folder.parentId ?? null);
      setLandOn(`folder:${folderId}`);
    },
    [filed.tree.folders],
  );

  useMenuButton(
    section === "playlists" && openFolderId !== null
      ? () => {
          leaveFolder(openFolderId);
        }
      : null,
    true,
  );
  const mixes = useQuery(musicQueries.mixes());
  const watching = useQuery(profileQueries.watching());
  const listening = useQuery({ ...bookQueries.listening(), enabled: stock?.audiobooks === true });
  const discovered = useQuery({
    ...bookQueries.discover(),
    enabled: stock?.audiobooks === true && (isHome || section === "audiobooks"),
  });
  const podcasts = useQuery({
    ...podcastQueries.mine(),
    enabled: !isKids && (isHome || section === "podcasts"),
  });
  const heardPodcasts = isKids ? undefined : podcasts.data;
  const topPodcasts = useInfiniteQuery({
    ...podcastQueries.top(),
    enabled: !isKids && section === "podcasts",
  });
  const radio = useQuery({
    ...radioQueries.mine(),
    enabled: !isKids && stock?.music === true && (isHome || section === "radio"),
  });
  const stations = isKids ? undefined : radio.data;
  const popular = useQuery({
    ...radioQueries.search({ order: "clickcount" }),
    enabled: section === "radio",
  });
  const rising = useQuery({
    ...radioQueries.search({ order: "trend" }),
    enabled: section === "radio",
  });
  const songs = useInfiniteQuery({
    ...musicQueries.songs(EVERY_SONG),
    enabled: section === "songs",
  });
  const every = useEveryBook();
  const { state, player } = useMusicPlayer(theMusicPlayer());
  const playEpisode = usePlayEpisode();
  const playStation = usePlayStation();
  const screen = useTheScreen();
  const room = useRoomToFill();
  const upToBar = useHandOff("up", upTo);
  const [featured, setFeatured] = useState<MusicItem | null>(null);
  const resting = useRef<ReturnType<typeof setTimeout> | null>(null);

  const recent = useMemo(() => (albums.data ?? []).slice(0, RECENT).map(albumItem), [albums.data]);
  const everyArtist = useMemo(() => (artists.data ?? []).map(artistItem), [artists.data]);
  const tracks = useMemo(
    (): MusicTrack[] => (songs.data?.pages ?? []).flatMap((page) => page.tracks),
    [songs.data],
  );

  const playEpisodeHere = useCallback(
    (...asked: Parameters<typeof playEpisode>) => {
      playEpisode(...asked);
      onPlayed();
    },
    [playEpisode, onPlayed],
  );

  const playStationHere = useCallback(
    (...asked: Parameters<typeof playStation>) => {
      playStation(...asked);
      onPlayed();
    },
    [playStation, onPlayed],
  );

  const discoveredOf = useCallback(
    (kind: "nextInSeries" | "upcoming" | null): Shelf[] =>
      (discovered.data?.shelves ?? NOTHING)
        .filter((shelf) => kind === null || shelf.kind === kind)
        .map((shelf) => ({
          title:
            shelf.kind === "nextInSeries"
              ? t("common.nextInYourSeries")
              : shelf.kind === "upcoming"
                ? t("server.catalogue.discoverShelves.comingSoon")
                : shelf.kind === "becauseYouFinished"
                  ? t("common.becauseYouFinishedName", { name: shelf.about ?? "" })
                  : shelf.kind === "narrator"
                    ? t("common.readByName", { name: shelf.about ?? "" })
                    : shelf.kind === "author"
                      ? t("common.moreFromName", { name: shelf.about ?? "" })
                      : shelf.kind === "similarSeries"
                        ? t("common.seriesLikeYours")
                        : t("common.popularAudiobooks"),
          items: shelf.books.flatMap((book) =>
            book.bookId === null
              ? []
              : [
                  {
                    kind: "book" as const,
                    id: book.key,
                    title: book.title,
                    detail: book.author ?? "",
                    art: book.coverUrl,
                    view: null,
                    act: () => {
                      onOpenBook(book.bookId ?? "");
                    },
                  },
                ],
          ),
        })),
    [discovered.data, onOpenBook],
  );

  const homeShelves = useMemo((): Shelf[] => {
    const heard = played.data ?? NOTHING;
    const everyone = artists.data ?? NOTHING;
    const shelved = mixShelvesOf(mixes.data ?? NOTHING);
    const name = watching.data?.name;
    const minePlaylists = (playlists.data ?? NOTHING).filter((playlist) => playlist.isMine);

    return [
      {
        title: t("common.continueListening"),
        items: [
          ...stillListening(listening.data ?? NOTHING).map(({ book, detail }) =>
            bookItem(book, detail, onOpenBook),
          ),
          ...(heardPodcasts?.continuing ?? NOTHING).map((episode) =>
            episodeItem(episode, playEpisodeHere),
          ),
        ],
      },
      {
        title:
          name === undefined
            ? t("common.madeForYou")
            : t("screens.musicPage.musicHome.madeForName", { name }),
        items: shelved.madeFor.map(mixItem),
      },
      ...discoveredOf("nextInSeries"),
      {
        title: t("screens.musicPage.musicHome.recommendedStations"),
        items: shelved.stations.map(mixItem),
      },
      {
        title: t("screens.musicPage.musicHome.recents"),
        items: heard.slice(0, RECENT).map(albumItem),
      },
      {
        title: t("tv.music.yourTopArtists"),
        items: topArtistsOf(heard, everyone, RECENT).map(artistItem),
      },
      {
        title: t("tv.music.albumsYouMightLike"),
        items: albumsYouMightLike(albums.data ?? NOTHING, heard, everyone, RECENT).map(albumItem),
      },
      { title: t("screens.musicPage.musicHome.yourTopMixes"), items: shelved.top.map(mixItem) },
      { title: t("common.recentlyAdded"), items: recent },
      {
        title: t("common.yourPlaylists"),
        items: [LIKED_SONGS, ...minePlaylists.map(playlistItem)],
      },
      {
        title: t("common.newEpisodes"),
        items: (heardPodcasts?.newest ?? NOTHING).map((episode) =>
          episodeItem(episode, playEpisodeHere),
        ),
      },
      ...discoveredOf("upcoming"),
      {
        title: t("common.yourStations"),
        items: (stations?.favourites ?? NOTHING).map((station) =>
          stationItem(station, playStationHere),
        ),
      },
      {
        title: t("common.sharedWithYou"),
        items: (playlists.data ?? NOTHING).filter((playlist) => !playlist.isMine).map(playlistItem),
      },
      {
        title: t("client.requests.releaseTypeNames.compilations"),
        items: (compilations.data ?? NOTHING).map(albumItem),
      },
      { title: t("common.artists"), items: everyArtist },
    ].filter((shelf) => shelf.items.length > 0);
  }, [
    albums.data,
    artists.data,
    discoveredOf,
    compilations.data,
    everyArtist,
    listening.data,
    mixes.data,
    onOpenBook,
    playEpisodeHere,
    playStationHere,
    played.data,
    playlists.data,
    heardPodcasts,
    stations,
    recent,
    watching.data?.name,
  ]);

  const shortcuts = useMemo(
    () =>
      eachOnce([
        LIKED_SONGS,
        ...(playlists.data ?? NOTHING).filter((playlist) => playlist.isMine).map(playlistItem),
        ...(artists.data ?? NOTHING).filter((artist) => artist.isFavourite).map(artistItem),
        ...(played.data ?? NOTHING).slice(0, SHORTCUTS).map(albumItem),
        ...recent,
      ]).slice(0, SHORTCUTS),
    [artists.data, played.data, playlists.data, recent],
  );

  const part = useMemo((): { shelves: Shelf[]; grid: readonly MusicItem[]; isWaiting: boolean } => {
    switch (section) {
      case "albums":
        return {
          shelves: [],
          grid: (everyAlbum.data ?? NOTHING).map(albumItem),
          isWaiting: everyAlbum.isPending,
        };
      case "artists":
        return { shelves: [], grid: everyArtist, isWaiting: artists.isPending };
      case "playlists": {
        const opened =
          openFolderId === null ? null : findPlaylistFolder(filed.tree.folders, openFolderId);
        const above =
          opened?.folder.parentId === null || opened === null
            ? null
            : findPlaylistFolder(filed.tree.folders, opened.folder.parentId);

        return {
          shelves: [],
          grid:
            opened === null
              ? [
                  LIKED_SONGS,
                  ...filed.tree.folders.map((one) => folderItem(one, enterFolder)),
                  ...filed.tree.playlists.map(playlistItem),
                ]
              : [
                  {
                    kind: "folder" as const,
                    id: `back:${opened.folder.id}`,
                    title: above === null ? t("common.playlists") : above.folder.name,
                    detail: t("common.back"),
                    art: null,
                    view: null,
                    act: () => {
                      leaveFolder(opened.folder.id);
                    },
                  },
                  ...opened.folders.map((one) => folderItem(one, enterFolder)),
                  ...opened.playlists.map(playlistItem),
                ],
          isWaiting: filed.isReading,
        };
      }
      case "podcasts":
        return {
          shelves: [
            {
              title: t("common.yourShows"),
              items: (heardPodcasts?.shows ?? NOTHING).map((show) =>
                podcastItem(show, onOpenPodcast),
              ),
            },
            {
              title: t("common.continueListening"),
              items: (heardPodcasts?.continuing ?? NOTHING).map((episode) =>
                episodeItem(episode, playEpisodeHere),
              ),
            },
            {
              title: t("common.newEpisodes"),
              items: (heardPodcasts?.newest ?? NOTHING).map((episode) =>
                episodeItem(episode, playEpisodeHere),
              ),
            },
          ].filter((shelf) => shelf.items.length > 0),
          grid: (topPodcasts.data?.pages ?? NOTHING)
            .flatMap((page) => page.shows)
            .map((show) => podcastItem(show, onOpenPodcast)),
          isWaiting: topPodcasts.isPending,
        };
      case "radio":
        return {
          shelves: [
            {
              title: t("common.yourStations"),
              items: (stations?.favourites ?? NOTHING).map((station) =>
                stationItem(station, playStationHere),
              ),
            },
            {
              title: t("common.playedLately"),
              items: (stations?.recent ?? NOTHING).map((station) =>
                stationItem(station, playStationHere),
              ),
            },
            {
              title: t("common.rising"),
              items: (rising.data ?? NOTHING).map((station) =>
                stationItem(station, playStationHere),
              ),
            },
          ].filter((shelf) => shelf.items.length > 0),
          grid: (popular.data ?? NOTHING).map((station) => stationItem(station, playStationHere)),
          isWaiting: popular.isPending,
        };
      case "audiobooks":
        return {
          shelves: [
            {
              title: t("common.continueListening"),
              items: stillListening(listening.data ?? NOTHING).map(({ book, detail }) =>
                bookItem(book, detail, onOpenBook),
              ),
            },
            ...discoveredOf(null),
          ].filter((shelf) => shelf.items.length > 0),
          grid: every.books
            .filter(isToHear)
            .map((book) => bookItem(book, book.authors?.join(", ") ?? "", onOpenBook)),
          isWaiting: every.isPending,
        };
      case "home":
      case "songs":
        return { shelves: [], grid: NOTHING, isWaiting: false };
    }
  }, [
    section,
    everyAlbum.data,
    everyAlbum.isPending,
    everyArtist,
    artists.isPending,
    filed.tree,
    filed.isReading,
    openFolderId,
    enterFolder,
    leaveFolder,
    heardPodcasts,
    topPodcasts.data,
    topPodcasts.isPending,
    stations,
    rising.data,
    popular.data,
    popular.isPending,
    listening.data,
    every.books,
    every.isPending,
    discoveredOf,
    onOpenBook,
    onOpenPodcast,
    playEpisodeHere,
    playStationHere,
  ]);

  const shown = featured ?? recent[0] ?? null;

  useEffect(
    () => () => {
      if (resting.current !== null) {
        clearTimeout(resting.current);
      }
    },
    [],
  );

  useEffect(() => {
    onFeature(shown?.art ?? null);
  }, [shown?.art, onFeature]);

  const restOn = useCallback((item: MusicItem) => {
    if (resting.current !== null) {
      clearTimeout(resting.current);
    }

    resting.current = setTimeout(() => {
      setFeatured(item);
    }, RESTS_AFTER_MS);
  }, []);

  const restOnShelf = useCallback(
    (item: MusicItem) => {
      upToBar.leave();
      restOn(item);
    },
    [restOn, upToBar],
  );

  const shortcutWidth = Math.floor(
    (screen.width - tokens.space.edge * 2 - tokens.space.md * (ACROSS - 1)) / ACROSS,
  );
  const tileSize = Math.floor(
    (screen.width - tokens.space.edge * 2 - tokens.space.lg * (GRID_ACROSS - 1)) / GRID_ACROSS,
  );

  if (albums.isPending) {
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" color={tokens.colours.text} />
      </View>
    );
  }

  if (isHome && recent.length === 0 && (playlists.data ?? NOTHING).length === 0) {
    return (
      <View style={styles.waiting}>
        <Text style={styles.empty}>{t("common.noMusicYet")}</Text>
      </View>
    );
  }

  const names: Record<Section, string> = {
    home: t("common.home"),
    songs: t("common.songs2"),
    albums: t("common.albums"),
    artists: t("common.artists"),
    playlists: t("common.playlists"),
    podcasts: t("common.podcasts"),
    radio: t("screens.mixArtwork.station"),
    audiobooks: t("screens.adminArea.cataloguePanel.audiobooks"),
  };

  const top = (
    <View style={styles.top}>
      <SectionRow
        sections={SECTIONS.filter(isOffered).map((id) => ({
          id,
          label: names[id],
        }))}
        chosen={section}
        onChoose={setSection}
        onFocus={() => {
          upToBar.arrive();
        }}
      />

      {isHome ? (
        <FocusGuide isRemembering={rowsRememberTheirPlace} style={styles.grid}>
          {shortcuts.map((item) => (
            <MusicShortcut
              key={`${item.kind}:${item.id}`}
              item={item}
              width={shortcutWidth}
              onPress={onOpen}
              onFocus={restOnShelf}
            />
          ))}
        </FocusGuide>
      ) : null}

      {(isHome ? homeShelves : part.shelves).map((shelf) => (
        <MusicShelf
          key={shelf.title}
          title={shelf.title}
          items={shelf.items}
          onOpen={onOpen}
          onFocus={restOnShelf}
        />
      ))}

      {part.isWaiting || (section === "songs" && songs.isPending) ? (
        section === "home" ? null : (
          <ActivityIndicator size="large" color={tokens.colours.text} />
        )
      ) : null}
    </View>
  );

  return (
    <View style={styles.page} onLayout={room.onLayout}>
      <View style={styles.hero}>
        <Text numberOfLines={1} style={styles.name}>
          {shown?.title ?? t("common.audio")}
        </Text>
        {shown === null ? null : <Text style={styles.detail}>{shown.detail}</Text>}
      </View>

      {room.height === null ? null : section === "songs" ? (
        <FlatList
          {...roomAtTheEdge("down")}
          style={{ height: room.height - HERO }}
          data={tracks}
          keyExtractor={(track, at) => `${track.id}:${at.toString()}`}
          contentContainerStyle={styles.inside}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={top}
          onEndReachedThreshold={2}
          onEndReached={() => {
            if (songs.hasNextPage && !songs.isFetchingNextPage) {
              void songs.fetchNextPage();
            }
          }}
          renderItem={({ item, index }) => (
            <View style={styles.track}>
              <TrackRow
                track={item}
                place={index}
                isCurrent={state.current?.id === item.id}
                isPlaying={state.isPlaying}
                showsAlbum
                onFocus={() => {
                  upToBar.leave();
                }}
                onPress={(at) => {
                  player.play(tracks, at, { source: SONGS });
                  onPlayed();
                }}
              />
            </View>
          )}
        />
      ) : (
        <FlatList
          {...roomAtTheEdge("down")}
          style={{ height: room.height - HERO }}
          data={rowsOf(part.grid)}
          keyExtractor={(row) => row.map((item) => `${item.kind}:${item.id}`).join("|")}
          contentContainerStyle={styles.inside}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={top}
          onEndReachedThreshold={2}
          onEndReached={() => {
            if (
              section === "podcasts" &&
              topPodcasts.hasNextPage &&
              !topPodcasts.isFetchingNextPage
            ) {
              void topPodcasts.fetchNextPage();
            }
          }}
          renderItem={({ item: row }) => (
            <View style={styles.gridRow}>
              {row.map((item) => (
                <MusicTile
                  key={`${item.kind}:${item.id}`}
                  item={item}
                  size={tileSize}
                  hasPreferredFocus={
                    section === "playlists" && landOn === `${item.kind}:${item.id}`
                  }
                  onPress={onOpen}
                  onFocus={restOnShelf}
                />
              ))}
            </View>
          )}
        />
      )}
    </View>
  );
};

const Music = memo(MusicPage);

Music.displayName = "Music";

const styles = StyleSheet.create({
  page: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  hero: {
    height: HERO,
    justifyContent: "flex-end",
    paddingHorizontal: tokens.space.edge,
    paddingBottom: tokens.space.lg,
    gap: tokens.space.xs,
  },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    ...lineOnAndroid(tokens.type.hero),
    fontWeight: "800",
    maxWidth: 1300,
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  top: { gap: tokens.space.lg, paddingTop: tokens.space.sm, paddingBottom: tokens.space.md },
  inside: { paddingBottom: tokens.space.xl },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.edge,
  },
  gridRow: {
    flexDirection: "row",
    gap: tokens.space.lg,
    paddingHorizontal: tokens.space.edge,
    paddingBottom: tokens.space.lg,
  },
  track: { paddingHorizontal: tokens.space.edge - tokens.space.md },
});

export { Music };
