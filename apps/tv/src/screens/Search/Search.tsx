import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { collapseToShows } from "@ValenceCore/functions/collapseToShows";
import { useSettled } from "@ValenceClient/timing/useSettled";
import { whySearchFailed } from "@ValenceClient/query/whySearchFailed";
import { CatalogueShelf } from "@ValenceTv/components/CatalogueShelf/CatalogueShelf";
import { MediaCard } from "@ValenceTv/components/MediaCard/MediaCard";
import { MusicShelf } from "@ValenceTv/components/MusicShelf/MusicShelf";
import { albumItem } from "@ValenceTv/music/albumItem";
import { artistItem } from "@ValenceTv/music/artistItem";
import { playlistItem } from "@ValenceTv/music/playlistItem";
import { songItem } from "@ValenceTv/music/songItem";
import { SystemSearch } from "@ValenceTv/components/SystemSearch/SystemSearch";
import type { ChosenSearch } from "@ValenceTv/components/SystemSearch/SystemSearch.types";
import { RecentSearches } from "@ValenceTv/screens/Search/components/RecentSearches/RecentSearches";
import { useRecentSearches } from "@ValenceClient/recentSearches/useRecentSearches";
import { useMayRequest } from "@ValenceTv/requests/useMayRequest";
import { DiscoverPointer } from "@ValenceTv/screens/Search/components/DiscoverPointer/DiscoverPointer";
import { DiscoverResults } from "@ValenceTv/screens/Search/components/DiscoverResults/DiscoverResults";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type { MusicItem } from "@ValenceTv/music/MusicItem";
import type { SearchProps } from "@ValenceTv/screens/Search/Search.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const SETTLES_AFTER_MS = 300;

const AT_MOST = 60;

const ACROSS = 6;

const WATCHABLE_KINDS = new Set(["film", "series"]);

const FOLLOWED_EVERY_MS = 10_000;

/**
 * Whether a title from the film database is a film or a show, the only kinds a television asks for.
 *
 * @param title - The title.
 * @returns Whether it is one to offer here.
 */
const isWatchable = (title: CatalogueTitle): boolean => WATCHABLE_KINDS.has(title.kind);

/**
 * How often to look again at titles some of which are on their way, so each says where it has got
 * to without being opened; titles none of which are on their way are left alone.
 *
 * @param titles - The titles shown.
 * @returns How long to wait before looking again, or false to not look again.
 */
const followWhileOnTheirWay = (titles: readonly CatalogueTitle[]): number | false =>
  titles.some((title) => title.standing.status === "requested") ? FOLLOWED_EVERY_MS : false;

/**
 * Search, as the television searches everywhere else: its own keyboard along the top, and beneath
 * it every film and programme whose name matches, a programme once however many episodes match.
 *
 * Where this viewer may ask for what the library lacks, the space beneath the keyboard is not left
 * empty before anything is typed: it holds the shelves of the web's discovery page — what is
 * trending, what is popular, what is coming soon. Once something is typed, only the library is
 * searched, and where the film database knows films and shows by that name the library does not
 * have, a card beneath says how many and shows them in the library's place, to be asked for.
 *
 * The server is asked once the typing pauses rather than at every letter, and the answers already
 * shown stay while the next ones are read, so the results do not blink empty between letters. While
 * any title shown is on its way, the shelves and results are looked at again every few seconds, so
 * what each says keeps up with it.
 *
 * @param watchable - The libraries holding something to watch.
 * @param onOpen - Told which title in the library was chosen.
 * @param onAsk - Told which title the library lacks was chosen, to look at and ask for.
 * @param onFeature - Told which picture lights the page: the first poster on its shelves.
 * @param upTo - Where pressing up from the keyboard goes: the bar along the top.
 * @param hasMusic - Whether there is music to search as well: songs, artists, albums and playlists
 *   whose names match follow the films and shows, and choosing a song plays it.
 * @param onOpenMusic - Told which artist, album or playlist was chosen.
 * @param onPlayedMusic - Told once a chosen song has started playing, to show it.
 */
const Search = ({
  watchable,
  onOpen,
  onAsk,
  onFeature,
  upTo,
  hasMusic,
  onOpenMusic,
  onPlayedMusic,
}: SearchProps) => {
  const [typed, setTyped] = useState("");
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const asked = useSettled(typed.trim(), SETTLES_AFTER_MS);
  const mayRequest = useMayRequest();
  const [discoveringFor, setDiscoveringFor] = useState<string | null>(null);
  const [cameBackFrom, setCameBackFrom] = useState<string | null>(null);
  const [chosen, setChosen] = useState<ChosenSearch | null>(null);
  const recent = useRecentSearches();
  const { remember } = recent;

  const found = useQuery({
    ...libraryQueries.across(watchable, { search: asked, limit: AT_MOST }),
    enabled: watchable.length > 0 && asked !== "",
    placeholderData: (previous) => previous,
  });

  const discovery = useQuery({
    ...requestsQueries.discover(mayRequest && asked === ""),
    refetchInterval: (query) =>
      followWhileOnTheirWay((query.state.data?.shelves ?? []).flatMap((shelf) => shelf.titles)),
  });

  const films = useQuery({
    ...requestsQueries.askableSearch(asked, "film", mayRequest && asked !== ""),
    placeholderData: (previous) => previous,
    refetchInterval: (query) => followWhileOnTheirWay(query.state.data ?? []),
  });

  const shows = useQuery({
    ...requestsQueries.askableSearch(asked, "series", mayRequest && asked !== ""),
    placeholderData: (previous) => previous,
    refetchInterval: (query) => followWhileOnTheirWay(query.state.data ?? []),
  });

  const music = useQuery({
    ...musicQueries.search(asked),
    enabled: hasMusic && asked !== "",
    placeholderData: (previous) => previous,
  });

  const songs = useMemo(() => music.data?.tracks ?? [], [music.data]);
  const songItems = useMemo(() => songs.map(songItem), [songs]);
  const musicShelves = useMemo(
    () =>
      [
        { title: t("common.artists"), items: (music.data?.artists ?? []).map(artistItem) },
        { title: t("common.albums"), items: (music.data?.albums ?? []).map(albumItem) },
        { title: t("common.playlists"), items: (music.data?.playlists ?? []).map(playlistItem) },
      ].filter((shelf) => shelf.items.length > 0),
    [music.data],
  );

  const playSong = useCallback(
    (item: MusicItem) => {
      const at = songs.findIndex((track) => track.id === item.id);

      if (at !== -1) {
        theMusicPlayer().play(songs, at, { source: { kind: "search", id: null, name: asked } });
        remember(asked);
        onPlayedMusic();
      }
    },
    [songs, asked, remember, onPlayedMusic],
  );

  const items = useMemo(() => collapseToShows(found.data ?? []), [found.data]);

  const rows = useMemo(
    () =>
      Array.from({ length: Math.ceil(items.length / ACROSS) }, (_, at) =>
        items.slice(at * ACROSS, at * ACROSS + ACROSS),
      ),
    [items],
  );

  const lackingFilms = useMemo(
    () => (films.data ?? []).filter((title) => title.standing.status !== "library"),
    [films.data],
  );
  const lackingShows = useMemo(
    () => (shows.data ?? []).filter((title) => title.standing.status !== "library"),
    [shows.data],
  );
  const lacking = lackingFilms.length + lackingShows.length;
  const isDiscovering = asked !== "" && discoveringFor === asked;

  const shelves = useMemo(
    () =>
      (discovery.data?.shelves ?? [])
        .map((shelf) => ({ ...shelf, titles: shelf.titles.filter(isWatchable) }))
        .filter((shelf) => shelf.titles.length > 0),
    [discovery.data],
  );

  const lead = shelves[0]?.titles[0]?.posterUrl ?? null;

  useEffect(() => {
    onFeature(lead);
  }, [lead, onFeature]);

  const cardWidth =
    room === null
      ? undefined
      : Math.floor((room.width - tokens.space.edge * 2 - tokens.space.md * (ACROSS - 1)) / ACROSS);

  const hasMusicFound = songItems.length > 0 || musicShelves.length > 0;
  const isLooking = asked !== "" && (found.isLoading || music.isLoading);
  const isEmpty =
    asked !== "" && !isLooking && items.length === 0 && lacking === 0 && !hasMusicFound;
  const failed = [found, music, films, shows].find((query) => query.isError);

  /**
   * Remembers what was searched for, now that something it found is being opened.
   *
   * @param open - What opens it.
   * @returns The same, remembering first.
   */
  const opening =
    <Given,>(open: (given: Given) => void) =>
    (given: Given) => {
      remember(asked);
      open(given);
    };

  const chooseSearch = (words: string) => {
    setTyped(words);
    setChosen((last) => ({ words, at: (last?.at ?? 0) + 1 }));
    remember(words);
  };

  return (
    <SystemSearch
      placeholder={hasMusic ? t("tv.search.filmsShowsAndMusic") : t("common.filmsAndShows")}
      onChangeText={setTyped}
      chosen={chosen}
      onSubmit={() => {
        remember(typed);
      }}
      onResultsLayout={setRoom}
      upTo={upTo}
    >
      {room === null ? null : (
        <View style={{ width: room.width, height: room.height }}>
          {isLooking ? (
            <View style={styles.middle}>
              <ActivityIndicator size="large" color={tokens.colours.text} />
            </View>
          ) : isEmpty ? (
            <View style={styles.middle}>
              <Text style={styles.nothing}>
                {failed === undefined
                  ? t("tv.search.nothingCalledAskedHere", { asked })
                  : whySearchFailed(failed.error)}
              </Text>
            </View>
          ) : (
            <ScrollView
              {...roomAtTheEdge("down")}
              style={{ height: room.height }}
              contentContainerStyle={styles.inside}
              showsVerticalScrollIndicator={false}
            >
              {asked === "" && typed === "" ? (
                <RecentSearches
                  searches={recent.searches}
                  onChoose={chooseSearch}
                  onForget={recent.forget}
                  onClear={recent.clear}
                />
              ) : null}

              {asked === ""
                ? shelves.map((shelf) => (
                    <CatalogueShelf
                      key={shelf.id}
                      title={shelf.title}
                      titles={shelf.titles}
                      onOpen={onAsk}
                    />
                  ))
                : null}

              {isDiscovering ? (
                <DiscoverResults
                  asked={asked}
                  films={lackingFilms}
                  shows={lackingShows}
                  onAsk={opening(onAsk)}
                  onBack={() => {
                    setDiscoveringFor(null);
                    setCameBackFrom(asked);
                  }}
                />
              ) : null}

              {isDiscovering || rows.length === 0 ? null : (
                <View style={styles.grid}>
                  {rows.map((row) => (
                    <View key={row[0]?.id ?? "row"} style={styles.row}>
                      {row.map((media) => (
                        <MediaCard
                          key={media.id}
                          media={media}
                          shape="poster"
                          {...(cardWidth === undefined ? {} : { width: cardWidth })}
                          onPress={opening(onOpen)}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              )}

              {asked === "" || isDiscovering || songItems.length === 0 ? null : (
                <MusicShelf title={t("common.songs2")} items={songItems} onOpen={playSong} />
              )}

              {asked === "" || isDiscovering
                ? null
                : musicShelves.map((shelf) => (
                    <MusicShelf
                      key={shelf.title}
                      title={shelf.title}
                      items={shelf.items}
                      onOpen={opening(onOpenMusic)}
                    />
                  ))}

              {asked === "" || isDiscovering || lacking === 0 ? null : (
                <DiscoverPointer
                  asked={asked}
                  count={lacking}
                  isAlone={rows.length === 0 && !hasMusicFound}
                  hasPreferredFocus={cameBackFrom === asked}
                  onDiscover={() => {
                    setDiscoveringFor(asked);
                  }}
                />
              )}
            </ScrollView>
          )}
        </View>
      )}
    </SystemSearch>
  );
};

Search.displayName = "Search";

const styles = StyleSheet.create({
  middle: { flex: 1, alignItems: "center", justifyContent: "center" },
  nothing: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  inside: { paddingVertical: tokens.space.lg, gap: tokens.space.lg },
  grid: { paddingHorizontal: tokens.space.edge, gap: tokens.space.lg },
  row: { flexDirection: "row", gap: tokens.space.md },
});

export { Search };
