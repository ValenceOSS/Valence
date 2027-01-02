import { useWhereTheClockIs } from "@ValenceMobile/hooks/useWhereTheClockIs";
import { CLOCK_LINE } from "@ValenceMobile/platform/CLOCK_LINE";
import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { isEpisodicKind } from "@ValenceContracts/functions/isEpisodicKind";
import { AWrittenName } from "@ValenceMobile/components/AWrittenName/AWrittenName";
import { Film, SearchX, Tv } from "@keyline-icons/react-native";
import {
  BookOpen as BookOpenFilled,
  Film as FilmFilled,
  Home as HomeFilled,
  Headphones as HeadphonesFilled,
  Broadcast as BroadcastFilled,
  Tv as TvFilled,
} from "@keyline-icons/react-native/fill";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Collection } from "@ValenceContracts/schemas/Collection";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { byMediaId } from "@ValenceClient/playback/watchProgress";
import { useEverythingToBrowse } from "@ValenceClient/library/useEverythingToBrowse";
import {
  readBrowseArrangement,
  saveBrowseArrangement,
} from "@ValenceClient/library/browseArrangementPreference";
import { unwatchedByShow } from "@ValenceClient/library/unwatchedByShow";
import { howToFillIt } from "@ValenceClient/library/howToFillIt";
import { useLibraryFilters } from "@ValenceClient/library/useLibraryFilters";
import { watchedFraction } from "@ValenceContracts/schemas/WatchProgress";
import { ANothingHere } from "@ValenceMobile/components/ANothingHere/ANothingHere";
import { APosterGrid } from "@ValenceMobile/components/APosterGrid/APosterGrid";
import { SegmentedRow } from "@ValenceMobile/components/SegmentedRow/SegmentedRow";
import { Words } from "@ValenceMobile/components/Words/Words";
import { ACard } from "@ValenceMobile/components/ACard/ACard";
import { AMoodBackground } from "@ValenceMobile/components/AMoodBackground/AMoodBackground";
import { TheSearchBox } from "@ValenceMobile/components/TheSearch/components/TheSearchBox/TheSearchBox";
import type { ChosenSearch } from "@ValenceMobile/components/TheSearch/components/TheSearchBox/TheSearchBox.types";
import { useRecentSearches } from "@ValenceClient/recentSearches/useRecentSearches";
import { TheLiveTv } from "@ValenceMobile/components/TheLiveTv/TheLiveTv";
import { useHasLiveChannels } from "@ValenceClient/live/useHasLiveChannels";
import { LOCKUP } from "@ValenceMobile/theme/LOCKUP";
import { ACarriedMark } from "@ValenceMobile/components/ACarriedMark/ACarriedMark";
import { TheFilters } from "@ValenceMobile/components/TheLibrary/components/TheFilters/TheFilters";
import { TheHome } from "@ValenceMobile/components/TheLibrary/components/TheHome/TheHome";
import { ACollectionShelf } from "@ValenceMobile/components/ACollectionShelf/ACollectionShelf";
import { collectionQueries } from "@ValenceClient/query/collectionQueries";
import { collectionsHolding } from "@ValenceClient/collections/collectionsHolding";
import { TheBooks } from "@ValenceMobile/components/TheLibrary/components/TheBooks/TheBooks";
import { TheMusic } from "@ValenceMobile/components/TheLibrary/components/TheMusic/TheMusic";
import { useArtworkLights } from "@ValenceMobile/hooks/useArtworkLights";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { useTheBrand } from "@ValenceMobile/hooks/useTheBrand";
import { AnArrival } from "@ValenceMobile/components/AnArrival/AnArrival";
import { ARRIVING } from "@ValenceMobile/components/AnArrival/ARRIVING";
import { SPRINGS } from "@ValenceMobile/theme/SPRINGS";
import { IS_ON_TOP } from "@ValenceMobile/components/APageStack/IS_ON_TOP";
import { useIsOnTop } from "@ValenceMobile/hooks/useIsOnTop";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ABlur } from "@ValenceMobile/components/ABlur/ABlur";
import { SCREEN_EDGE } from "@ValenceMobile/components/Screen/SCREEN_EDGE";
import { UNDER_THE_STATUS_BAR } from "@ValenceMobile/components/Screen/UNDER_THE_STATUS_BAR";
import { useTheSideStrip } from "@ValenceMobile/hooks/useTheSideStrip";
import { theColours } from "@ValenceMobile/theme/theColours";
import { theVeilFor } from "@ValenceMobile/components/TheLibrary/theVeilFor";
import { usePluginThemeInStep } from "@ValenceMobile/plugins/usePluginThemeInStep";
import { librariesChosen } from "@ValenceClient/library/librariesChosen";
import { libraryOptionsFor } from "@ValenceClient/library/libraryOptionsFor";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { BlurTargetView } from "expo-blur";
import type { ComponentRef, ReactNode } from "react";
import type { ALight } from "@ValenceMobile/components/AMoodBackground/AMoodBackground.types";
import { EASINGS } from "@ValenceMobile/theme/EASINGS";
import type { Library, MediaSummary } from "@ValenceContracts/schemas/Library";
import type { Arrangement } from "@ValenceClient/library/browseArrangementPreference";
import type { TheLibraryProps } from "@ValenceMobile/components/TheLibrary/TheLibrary.types";
import { t } from "@ValenceI18n/t";
import { useStockedKinds } from "@ValenceClient/library/useStockedKinds";
import { AChoiceMenu } from "@ValenceMobile/components/AChoiceMenu/AChoiceMenu";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";

const EVERY = "every";

const NO_LIGHTS: ALight[] = [];

const BAR_TALL = 50;

const UNDER_THE_BAR = 10;

const ARRIVES = { ...SPRINGS.rise, overshootClamping: true, useNativeDriver: true } as const;

const NO_LIBRARIES: readonly Library[] = [];

const SEARCH = "search";

const SIDES = ["home", "search", "calendar"] as const;

/**
 * Notes whether a part has been scrolled from its top, which is what brings the bar's blur in.
 *
 * @param was - What was noted of every part.
 * @param which - The part.
 * @param isScrolled - Whether it has been scrolled from its top.
 * @returns What is noted now, the same record where nothing changed.
 */
const noteScrolled = (
  was: Readonly<Record<string, boolean>>,
  which: string,
  isScrolled: boolean,
): Readonly<Record<string, boolean>> =>
  was[which] === isScrolled ? was : { ...was, [which]: isScrolled };

/**
 * What a poster on the grid is known by.
 *
 * @param media - The film, or the episode standing for its programme.
 * @returns Its key.
 */
const keyOfCell = (media: MediaSummary): string => media.id;

const BAR_MOVES_OVER = 260;

const BAR_TURNS_AFTER = 10;

const BAR_LIFTS_BY = 24;

const PARTS_BELOW_BY = 12;

const NO_COLLECTIONS: readonly Collection[] = [];

const BESIDE_THE_CLOCK_HIGH = 40;

const UNDER_THE_CLOCK_ROW = 12;

const styles = StyleSheet.create({
  brand: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: LOCKUP.nameSize * LOCKUP.gapOfTheSize,
  },
  arriving: { gap: 20 },
  hidden: { opacity: 0 },
  bar: {
    gap: PARTS_BELOW_BY,
    paddingBottom: UNDER_THE_BAR,
    paddingHorizontal: SCREEN_EDGE,
  },
  topRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  besideTheClock: { height: BESIDE_THE_CLOCK_HIGH, left: SCREEN_EDGE, position: "absolute" },
  edge: { bottom: 0, height: StyleSheet.hairlineWidth, left: 0, position: "absolute", right: 0 },
  fixed: { left: 0, position: "absolute", right: 0, top: 0 },
  lit: { flex: 1 },
  parts: { alignSelf: "stretch" },
  searchInstead: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
});

/**
 * What is in this household's libraries, laid out as the web's are: a home page of shelves, and
 * films and programmes each as a grid of their own, over the web's lights — coloured on the home
 * page by its hero's backdrop, and the house colours elsewhere. The hero's clip plays only in its
 * own card.
 *
 * Films and programmes each take the web's filters and order, the order remembered for each on this
 * phone, and where there is more than one library of a kind, a choice of which, and music is
 * offered as the web offers it, from its albums, artists and playlists, and books as the web offers
 * them, what somebody is part way through first.
 *
 * Programmes are read as their episodes gathered into programmes, as the web reads them, since
 * genre and year belong to the episodes and a programme is ordered by when its newest one arrived.
 *
 * On a folding phone whose clock and camera sit at the right of the top, the rest of that row is
 * empty, so the mark, the name and the corner go up into it, level with the clock and stopping
 * short of it.
 *
 * @param onWatch - Told to play something, and from where.
 * @param onLookAt - Told which title somebody wants to see more of.
 * @param onLookAtShow - Told which programme, in which library.
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open an artist.
 * @param onPlaylist - Told to open a playlist.
 * @param onCollection - Told to open a collection.
 * @param onLiked - Told to open the songs this profile has liked.
 * @param onMix - Told to open a mix Valence made.
 * @param onAllAlbums - Told somebody wants every album.
 * @param onAllArtists - Told somebody wants every artist.
 * @param onPodcast - Told to open a podcast.
 * @param onAsk - Told to ask for an album or a book the library does not have.
 * @param onAllCompilations - Told somebody wants every compilation.
 * @param onBook - Told to open a book.
 * @param onRead - Told to carry on reading a book.
 * @param onListen - Told to carry on listening to a book.
 * @param side - Which of the pages beside the library shows — the library itself, Search or
 *   Calendar — each sliding in beneath the same bar and over the same background.
 * @param searchPage - Draws Search beneath the bar.
 * @param calendarPage - Draws the calendar beneath the bar.
 * @param corner - What stands in the bar's top corner, across from the name — the way to scan a
 *   television's code and the way to the inbox.
 * @param isMarkWaiting - Whether the mark in its bar holds off taking up the mark flying in, while
 *   the library is not to be seen.
 */
const TheLibrary = ({
  onWatch,
  onLookAt,
  onLookAtShow,
  onAlbum,
  onArtist,
  onPlaylist,
  onCollection,
  onLiked,
  onMix,
  onAllAlbums,
  onAllArtists,
  onPodcast,
  onAsk,
  onAllCompilations,
  onBook,
  onRead,
  onListen,
  side = "home",
  searchPage,
  calendarPage,
  corner,
  isMarkWaiting = false,
}: TheLibraryProps) => {
  const colours = useTheColours();
  const brand = useTheBrand();
  const told = useRef({ onWatch, onLookAt, onLookAtShow, onCollection });
  const libraries = useQuery(libraryQueries.all());
  const faces = useQuery(linkingQueries.faces());
  const watched = useQuery(viewingQueries.progress());
  const filters = useLibraryFilters();
  const [part, setPart] = useState("home");
  const [barTall, setBarTall] = useState(BAR_TALL);
  const [barAway] = useState(() => new Animated.Value(0));
  const [isBarAway, setIsBarAway] = useState(false);
  const [partsTall, setPartsTall] = useState(0);
  const [searchingFor, setSearchingFor] = useState("");
  const [chosenSearch, setChosenSearch] = useState<ChosenSearch | null>(null);
  const { remember: rememberSearch } = useRecentSearches();
  const chooseSearch = useCallback((words: string) => {
    setChosenSearch({ words });
  }, []);

  usePluginThemeInStep();
  const isSearching = side === "search";
  const isAside = side !== "home";
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set([side]));
  const { width: wide } = useWindowDimensions();

  useEffect(() => {
    setSeen((was) => (was.has(side) ? was : new Set([...was, side])));
  }, [side]);
  const [along] = useState(() => new Animated.Value(SIDES.indexOf(side)));
  const [isSliding, setIsSliding] = useState(false);
  const slidTo = useRef(side);

  useEffect(() => {
    if (slidTo.current === side) {
      return;
    }

    slidTo.current = side;
    setIsBarAway(false);
    setIsSliding(true);
    Animated.timing(along, {
      toValue: SIDES.indexOf(side),
      duration: BAR_MOVES_OVER,
      easing: EASINGS.inOutCubic,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setIsSliding(false);
      }
    });
  }, [side, along]);
  const turnedAt = useRef(0);
  const beneath = useRef<ComponentRef<typeof View>>(null);
  const isAway = isBarAway && !isAside;
  const aside = useRef(isAside);

  useLayoutEffect(() => {
    aside.current = isAside;
  }, [isAside]);

  useEffect(() => {
    Animated.timing(barAway, {
      toValue: isAway ? 1 : 0,
      duration: BAR_MOVES_OVER,
      easing: EASINGS.outCubic,
      useNativeDriver: true,
    }).start();
  }, [isAway, barAway]);

  const following = useRef({ barTall, isBarAway });

  useLayoutEffect(() => {
    following.current = { barTall, isBarAway };
  }, [barTall, isBarAway]);

  const followScroll = useCallback((y: number) => {
    if (aside.current) {
      return;
    }

    const turnTo = (isNowAway: boolean) => {
      turnedAt.current = y;

      if (following.current.isBarAway !== isNowAway) {
        following.current = { ...following.current, isBarAway: isNowAway };
        setIsBarAway(isNowAway);
      }
    };

    if (y < following.current.barTall) {
      turnTo(false);

      return;
    }

    if (y - turnedAt.current > BAR_TURNS_AFTER) {
      turnTo(true);
    } else if (turnedAt.current - y > BAR_TURNS_AFTER) {
      turnTo(false);
    } else if (following.current.isBarAway ? y > turnedAt.current : y < turnedAt.current) {
      turnedAt.current = y;
    }
  }, []);
  const [scrolled, setScrolled] = useState<Readonly<Record<string, boolean>>>({});
  const isPast = scrolled[isAside ? side : part] === true;
  const room = useSafeAreaInsets();
  const clockTakes = useWhereTheClockIs();
  const isBrandBesideTheClock = clockTakes !== null;
  const barTop = isBrandBesideTheClock
    ? Math.min(
        room.top + UNDER_THE_STATUS_BAR,
        CLOCK_LINE + BESIDE_THE_CLOCK_HIGH / 2 + UNDER_THE_CLOCK_ROW,
      )
    : room.top + UNDER_THE_STATUS_BAR;
  const lifted = room.top + UNDER_THE_STATUS_BAR - barTop;
  const strip = useTheSideStrip();
  const [arriving] = useState(() => new Animated.Value(0));
  const isOnTop = useIsOnTop();

  useLayoutEffect(() => {
    told.current = { onWatch, onLookAt, onLookAtShow, onCollection };
  });

  useLayoutEffect(() => {
    Animated.spring(arriving, { ...ARRIVES, toValue: 0 }).start();
  }, [part, arriving]);

  const watch = useCallback((mediaId: string, startSeconds: number) => {
    told.current.onWatch(mediaId, startSeconds);
  }, []);
  const lookAt = useCallback((mediaId: string) => {
    told.current.onLookAt(mediaId);
  }, []);
  const lookAtShow = useCallback((libraryId: string, showId: string) => {
    told.current.onLookAtShow(libraryId, showId);
  }, []);
  const lookAtCollection = useCallback((collectionId: string) => {
    told.current.onCollection(collectionId);
  }, []);
  const [chosen, setChosen] = useState(EVERY);
  const [arrangements, setArrangements] = useState<Readonly<Record<string, Arrangement>>>({});
  const arrangement = arrangements[part] ?? readBrowseArrangement(part);
  const arrange = useCallback(
    (next: Arrangement) => {
      setArrangements((was) => ({ ...was, [part]: next }));
      saveBrowseArrangement(part, next);
    },
    [part],
  );
  const [heroic, setHeroic] = useState<string | null>(null);
  const backdrop = useArtworkLights(part === "home" ? heroic : null);
  const palette = part === "home" ? backdrop : NO_LIGHTS;
  const onShowing = useCallback((media: MediaSummary | null) => {
    setHeroic(media !== null && media.hasBackdrop ? media.id : null);
  }, []);
  const howFar = useMemo(() => byMediaId(watched.data ?? []), [watched.data]);
  const { films, programmes, hasAudio, bookLibraries, watchable } = useMemo(() => {
    const every = libraries.data ?? NO_LIBRARIES;
    const filmLibraries = every.filter(
      (library) => library.kind === "movies" || library.kind === "anime",
    );
    const programmeLibraries = every.filter((library) => isEpisodicKind(library.kind));

    return {
      films: filmLibraries,
      programmes: programmeLibraries,
      hasAudio: every.some((library) => library.kind === "music" || library.kind === "audiobooks"),
      bookLibraries: every
        .filter((library) => isBookKind(library.kind))
        .map((library) => library.id),
      watchable: [...filmLibraries, ...programmeLibraries].map((library) => library.id),
    };
  }, [libraries.data]);
  const stock = useStockedKinds();
  const hasStockedAudio = stock === null ? hasAudio : stock.music || stock.audiobooks;
  const hasLiveTv = useHasLiveChannels();
  const drawsItsOwn = part === "home" || part === "music" || part === "books" || part === "live";
  const ofThisKind = useMemo(
    () => (part === "films" ? films : part === "shows" ? programmes : NO_LIBRARIES),
    [part, films, programmes],
  );
  const reading = librariesChosen(ofThisKind, chosen === EVERY ? null : chosen).map(
    (library) => library.id,
  );
  const isFiltered = filters.selected.size > 0;
  const parts = [
    { id: "home", label: t("common.home"), icon: HomeFilled },
    ...(films.length > 0 && stock?.films !== false
      ? [{ id: "films", label: t("common.films"), icon: FilmFilled }]
      : []),
    ...(programmes.length > 0 && stock?.shows !== false
      ? [{ id: "shows", label: t("common.shows"), icon: TvFilled }]
      : []),
    ...(hasLiveTv ? [{ id: "live", label: t("common.liveTv"), icon: BroadcastFilled }] : []),
    ...(hasStockedAudio
      ? [{ id: "music", label: t("common.audio"), icon: HeadphonesFilled }]
      : []),
    ...(bookLibraries.length > 0 && stock?.books !== false
      ? [{ id: "books", label: t("common.books"), icon: BookOpenFilled }]
      : []),
  ];

  const isFinished = useCallback(
    (mediaId: string) => howFar.get(mediaId)?.isFinished === true,
    [howFar],
  );
  const { found, cells, isWaiting } = useEverythingToBrowse({
    libraryIds: reading,
    kind: part === "shows" ? "shows" : "films",
    asked: filters.asked,
    arrangement,
    isFinished,
    isWanted: part === "films" || part === "shows",
  });
  const left = useMemo(
    () => (part === "shows" ? unwatchedByShow(found, isFinished) : null),
    [part, found, isFinished],
  );
  const hasAnything = found.length > 0;

  /**
   * Draws a part of the library over its lights: on the home page, the colours of the hero's
   * backdrop; the house colours everywhere else.
   *
   * @param drawn - The part.
   * @returns It, lit.
   */
  const lit = (drawn: ReactNode) => (
    <View style={styles.lit}>
      <BlurTargetView ref={beneath} style={styles.lit}>
        <AMoodBackground palette={palette} ground={colours.surface} veil={theVeilFor(colours)} />
        <ARRIVING.Provider value={arriving}>{drawn}</ARRIVING.Provider>
      </BlurTargetView>
      {bar}
    </View>
  );

  const bar = (
    <View
      style={[
        styles.fixed,
        {
          paddingLeft: strip?.side === "left" ? strip.breadth : 0,
          paddingRight: strip?.side === "right" ? strip.breadth : 0,
          paddingTop: barTop,
        },
      ]}
      pointerEvents="box-none"
    >
      <Animated.View
        collapsable={false}
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              {
                translateY: barAway.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -partsTall],
                }),
              },
            ],
          },
        ]}
      >
        <ABlur
          over={beneath}
          isDark={colours.surface === theColours.dark.surface}
          isOn={isPast}
          changesOver={250}
        />
        <View style={[styles.edge, { backgroundColor: colours.border, opacity: isPast ? 1 : 0 }]} />
      </Animated.View>
      <View
        style={styles.bar}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => {
          setBarTall(nativeEvent.layout.height - lifted);
        }}
      >
        <View
          style={[
            styles.topRow,
            isBrandBesideTheClock && [
              styles.besideTheClock,
              {
                right: clockTakes,
                top: CLOCK_LINE - barTop - BESIDE_THE_CLOCK_HIGH / 2,
              },
            ],
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.brand}>
            <ACarriedMark isWaiting={isMarkWaiting} high={LOCKUP.markHigh} />
            <AWrittenName key={brand.name ?? ""} name={brand.name ?? t("common.valence")} />
          </View>
          {corner}
        </View>
        <Animated.View
          collapsable={false}
          pointerEvents={isAway ? "none" : "auto"}
          onLayout={({ nativeEvent }) => {
            setPartsTall(nativeEvent.layout.height + PARTS_BELOW_BY);
          }}
          style={[
            styles.parts,
            {
              transform: [
                {
                  translateY: barAway.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -BAR_LIFTS_BY],
                  }),
                },
              ],
            },
          ]}
        >
          <View pointerEvents={isAside ? "none" : "auto"}>
            <SegmentedRow
              label={t("common.whatToShow")}
              fills
              isShown={!isAside && !isBarAway}
              items={parts}
              value={part}
              onSelect={(next) => {
                if (next === part) {
                  return;
                }

                const from = parts.findIndex((one) => one.id === part);
                const to = parts.findIndex((one) => one.id === next);

                arriving.setValue(to > from ? 1 : -1);
                setIsBarAway(false);
                turnedAt.current = 0;
                setPart(next);
                setChosen(EVERY);
                filters.clear();
              }}
            />
          </View>
          <View pointerEvents={isSearching ? "auto" : "none"} style={styles.searchInstead}>
            <TheSearchBox
              placeholder={t("common.filmsProgrammesPeople")}
              onSettle={setSearchingFor}
              chosen={chosenSearch}
              onSubmit={rememberSearch}
              isCapsule
              isShown={isSearching}
            />
          </View>
          <View pointerEvents={side === "calendar" ? "auto" : "none"} style={styles.searchInstead}>
            {side === "calendar" ? <Words size="title">{t("common.calendar")}</Words> : null}
          </View>
        </Animated.View>
      </View>
    </View>
  );

  const searchScrolled = useCallback((isScrolled: boolean) => {
    setScrolled((was) => noteScrolled(was, SEARCH, isScrolled));
  }, []);

  const calendarScrolled = useCallback((isScrolled: boolean) => {
    setScrolled((was) => noteScrolled(was, "calendar", isScrolled));
  }, []);

  const homeScrolled = useCallback((isScrolled: boolean) => {
    setScrolled((was) => noteScrolled(was, "home", isScrolled));
  }, []);
  const partScrolled = useCallback(
    (isScrolled: boolean) => {
      setScrolled((was) => noteScrolled(was, part, isScrolled));
    },
    [part],
  );

  const collections = useQuery({
    ...collectionQueries.all(),
    enabled: part === "films" || part === "shows",
  });
  const ofItsKind = useMemo(
    () =>
      part === "films" || part === "shows"
        ? collectionsHolding(collections.data ?? [], part === "films" ? "film" : "series")
        : NO_COLLECTIONS,
    [part, collections.data],
  );

  const header = useMemo(
    () => (
      <>
        <View style={{ height: barTall - UNDER_THE_BAR }} />

        {!libraries.isError && !isWaiting && drawsItsOwn ? null : (
          <AnArrival style={styles.arriving}>
            {libraries.isError ? (
              <Words tone="danger">{t("common.thoseCouldNotBeRead")}</Words>
            ) : null}

            {ofThisKind.length > 1 ? (
              <AChoiceMenu
                label={t("common.whichLibrary")}
                items={libraryOptionsFor(ofThisKind, faces.data ?? [], EVERY, t("common.all"))}
                value={chosen}
                onSelect={setChosen}
              />
            ) : null}

            {drawsItsOwn ? null : (
              <TheFilters
                groups={filters.groups}
                selected={filters.selected}
                onChange={filters.change}
                onClear={filters.clear}
                arrangement={arrangement}
                onArrange={arrange}
              />
            )}

            {drawsItsOwn || ofItsKind.length === 0 ? null : (
              <ACollectionShelf collections={ofItsKind} onLookAtCollection={lookAtCollection} />
            )}

            {isWaiting ? <ASpinner colour={colours.textMuted} /> : null}

            {!drawsItsOwn && !isWaiting && cells.length === 0 ? (
              hasAnything ? (
                <ANothingHere
                  of={part === "films" ? Film : Tv}
                  title={t("common.youHaveWatchedEverythingHere")}
                />
              ) : isFiltered ? (
                <ANothingHere
                  of={SearchX}
                  title={t("common.nothingMatchesThose")}
                  detail={t("phone.theLibrary.tryFewerFiltersOrClearThem")}
                />
              ) : (
                <ANothingHere
                  of={part === "films" ? Film : Tv}
                  title={part === "films" ? t("common.noFilmsYet") : t("common.noShowsYet")}
                  detail={howToFillIt(
                    chosen === EVERY && ofThisKind.length > 1 ? "everyLibrary" : "oneLibrary",
                    false,
                  )}
                />
              )
            ) : null}
          </AnArrival>
        )}
      </>
    ),
    [
      barTall,
      libraries.isError,
      isWaiting,
      drawsItsOwn,
      ofThisKind,
      faces.data,
      chosen,
      filters.groups,
      filters.selected,
      filters.change,
      filters.clear,
      colours.textMuted,
      cells.length,
      hasAnything,
      isFiltered,
      part,
      arrangement,
      arrange,
      ofItsKind,
      lookAtCollection,
    ],
  );

  const drawn = useCallback(
    (media: MediaSummary, wide: number) => {
      const known = howFar.get(media.id);

      return (
        <ACard
          media={media}
          asProgramme={part === "shows"}
          watched={known === undefined ? 0 : watchedFraction(known)}
          count={left?.get(media.seriesId ?? media.seriesTitle ?? "") ?? 0}
          wide={wide}
          onLookAt={lookAt}
          onLookAtShow={lookAtShow}
        />
      );
    },
    [howFar, part, left, lookAt, lookAtShow],
  );

  const slides = useMemo(() => {
    const at = (which: (typeof SIDES)[number]) =>
      along.interpolate({
        inputRange: [0, SIDES.length - 1],
        outputRange: [
          SIDES.indexOf(which) * wide,
          (SIDES.indexOf(which) - (SIDES.length - 1)) * wide,
        ],
      });

    return {
      home: at("home"),
      search: at("search"),
      calendar: at("calendar"),
    };
  }, [along, wide]);
  const underTheBar = useMemo(
    () => <View style={{ height: barTall - UNDER_THE_BAR }} />,
    [barTall],
  );
  const searchShown = useMemo(
    () => searchPage?.(underTheBar, searchingFor, searchScrolled, chooseSearch),
    [searchPage, underTheBar, searchingFor, searchScrolled, chooseSearch],
  );
  const calendarShown = useMemo(
    () => calendarPage?.(underTheBar, calendarScrolled),
    [calendarPage, underTheBar, calendarScrolled],
  );
  const sidePages = [
    ["search", searchShown],
    ["calendar", calendarShown],
  ] as const;

  const isHomeSeen = part === "home";

  const home = (
    <View
      collapsable={false}
      style={[StyleSheet.absoluteFill, isHomeSeen ? null : styles.hidden]}
      pointerEvents={isHomeSeen ? "auto" : "none"}
      accessibilityElementsHidden={!isHomeSeen || isAside}
      importantForAccessibility={isHomeSeen && !isAside ? "auto" : "no-hide-descendants"}
    >
      <IS_ON_TOP.Provider value={isOnTop && part === "home"}>
        <TheHome
          header={header}
          isOnScreen={part === "home" && !isAside && isOnTop}
          watchable={watchable}
          librariesAre={
            libraries.data === undefined
              ? "reading"
              : libraries.data.length === 0
                ? "missing"
                : "there"
          }
          onWatch={watch}
          onLookAt={lookAt}
          onLookAtShow={lookAtShow}
          onShowing={onShowing}
          onScrolled={homeScrolled}
          onScrolledTo={followScroll}
        />
      </IS_ON_TOP.Provider>
    </View>
  );

  return lit(
    <>
      <Animated.View
        collapsable={false}
        renderToHardwareTextureAndroid={isSliding}
        pointerEvents={isAside ? "none" : "box-none"}
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: slides.home }] }]}
      >
        {home}
        {part === "home" ? null : part === "live" ? (
          <TheLiveTv header={header} onScrolled={partScrolled} />
        ) : part === "books" ? (
          <TheBooks
            header={header}
            libraryIds={bookLibraries}
            onBook={onBook}
            onRead={onRead}
            onListen={onListen}
            onScrolled={partScrolled}
            onScrolledTo={followScroll}
          />
        ) : part === "music" ? (
          <TheMusic
            header={header}
            onAlbum={onAlbum}
            onArtist={onArtist}
            onPlaylist={onPlaylist}
            onLiked={onLiked}
            onMix={onMix}
            onBook={onBook}
            onPodcast={onPodcast}
            onAsk={onAsk}
            onAllAlbums={onAllAlbums}
            onAllArtists={onAllArtists}
            {...(onAllCompilations === undefined ? {} : { onAllCompilations })}
            onScrolled={partScrolled}
          />
        ) : (
          <APosterGrid
            header={header}
            items={cells}
            onScrolled={partScrolled}
            onScrolledTo={followScroll}
            keyOf={keyOfCell}
            drawn={drawn}
          />
        )}
      </Animated.View>

      {sidePages.map(([which, page]) =>
        !seen.has(which) || page === undefined ? null : (
          <Animated.View
            key={which}
            collapsable={false}
            renderToHardwareTextureAndroid={isSliding}
            pointerEvents={side === which ? "box-none" : "none"}
            accessibilityElementsHidden={side !== which}
            importantForAccessibility={side === which ? "auto" : "no-hide-descendants"}
            style={[StyleSheet.absoluteFill, { transform: [{ translateX: slides[which] }] }]}
          >
            <IS_ON_TOP.Provider value={isOnTop && side === which}>{page}</IS_ON_TOP.Provider>
          </Animated.View>
        ),
      )}
    </>,
  );
};

TheLibrary.displayName = "TheLibrary";

export { TheLibrary };
