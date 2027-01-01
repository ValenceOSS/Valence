import { hasWatchedAnything } from "@ValenceClient/playback/hasWatchedAnything";
import { Film, FolderOpen } from "@keyline-icons/react-native";
import { RESUMING } from "@ValenceClient/library/groupIntoRails";
import { useAskToDismiss } from "@ValenceNative/library/useAskToDismiss";
import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { freshFlags } from "@ValenceClient/library/freshFlags";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FlatList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { isOnItsFirstTry } from "@ValenceClient/query/isOnItsFirstTry";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { howToFillIt } from "@ValenceClient/library/howToFillIt";
import { pickFeatured } from "@ValenceClient/library/pickFeatured";
import { useHomeRows } from "@ValenceClient/library/useHomeRows";
import { useKidsHomeRows } from "@ValenceClient/library/useKidsHomeRows";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { byMediaId } from "@ValenceClient/playback/watchProgress";
import { AnArrival } from "@ValenceMobile/components/AnArrival/AnArrival";
import { ANothingHere } from "@ValenceMobile/components/ANothingHere/ANothingHere";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { UNDER_THE_STATUS_BAR } from "@ValenceMobile/components/Screen/UNDER_THE_STATUS_BAR";
import { THE_FIRST_SCREEN_IS_READY } from "@ValenceMobile/components/ASplash/THE_FIRST_SCREEN_IS_READY";
import { TheFeatured } from "@ValenceMobile/components/TheLibrary/components/TheFeatured/TheFeatured";
import { AHomeShelf } from "@ValenceMobile/components/TheLibrary/components/TheHome/components/AHomeShelf/AHomeShelf";
import { useHoldAGenre } from "@ValenceMobile/components/TheLibrary/components/TheHome/useHoldAGenre";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { ComingUp } from "@ValenceContracts/schemas/Show";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { AShelfOf } from "@ValenceMobile/components/TheLibrary/components/TheHome/components/AHomeShelf/AHomeShelf.types";
import type { TheHomeProps } from "@ValenceMobile/components/TheLibrary/components/TheHome/TheHome.types";
import { t } from "@ValenceI18n/t";
import { TABS_FOLLOW_SCROLLING } from "@ValenceMobile/components/TheTabs/TABS_FOLLOW_SCROLLING";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";

const FEATURED = 5;

const FEATURED_FROM = 200;

const SCROLLED = 4;

const STILL_SEEN_BY = 96;

const NOTHING_COMING: ComingUp["shows"] = [];

const NOTHING_FEATURED: readonly MediaSummary[] = [];

const styles = StyleSheet.create({
  header: { gap: 20 },
  whole: { flex: 1 },
});

/**
 * What a shelf is known by in the list.
 *
 * @param shelf - The shelf.
 * @returns Its key.
 */
const keyOfShelf = (shelf: AShelfOf): string =>
  shelf.kind === "rail" ? shelf.rail.id : "coming-up";

/**
 * The library's front page, as the web's: a few things featured, then shelves — what somebody is
 * part way through, what is coming up, what was picked for them, what is new and acclaimed, and a
 * shelf for each genre and decade, more of them arriving as they scroll.
 *
 * Only the shelves in view are drawn, so the ones that keep arriving cost nothing until reached,
 * and a shelf is drawn again only when what it holds changes: which titles are flagged as new is
 * worked out afresh as shelves arrive, but handed down anew only when the flags themselves change.
 *
 * It says it is ready once the first shelves and what is coming up are both in, so Coming up never
 * drops in after the rest.
 *
 * A kids’ profile is shown its own front page: nothing coming up, only its rows — the programmes it
 * watches most drawn round, what it is part way through, its favourite programmes, collections and
 * films for children — on posters, and a hero only until it has watched a minute of something. With
 * nothing on it, it is told to ask the owner rather than the server admin.
 *
 * Scrolling does as little as it can: what is told the page and the tabs is told as it scrolls, but
 * the page is drawn again only when the hero passes in or out of view or the page leaves its top.
 *
 * @param header - What sits above it all and scrolls away with it.
 * @param watchable - The libraries holding films and programmes.
 * @param librariesAre - Whether the libraries are still being read, the server has none at all, or
 *   it has some — nothing is called empty until they are read, and none at all is said differently
 *   from libraries with nothing in them yet.
 * @param onWatch - Told to play something, and from where.
 * @param onLookAt - Told to open a title.
 * @param onLookAtShow - Told to open a programme.
 * @param onShowing - Told which title the hero is showing, so the page can take its colours.
 * @param onScrolled - Told whether the page has been scrolled from its top.
 * @param onScrolledTo - Told how far down it has been scrolled, as it scrolls.
 * @param isOnScreen - Whether home is the part showing, rather than kept hidden behind another.
 */
const TheHomePage = ({
  header,
  watchable,
  librariesAre,
  onWatch,
  onLookAt,
  onLookAtShow,
  onShowing,
  onScrolled,
  onScrolledTo,
  isOnScreen = true,
}: TheHomeProps) => {
  const colours = useTheColours();
  const room = useSafeAreaInsets();
  const who = useQuery(sessionQueries.who());
  const watched = useQuery(viewingQueries.progress());
  const progress = useMemo(() => byMediaId(watched.data ?? []), [watched.data]);
  const viewer = who.data?.id ?? null;
  const isKids = useIsWatchingKids();
  const everyonesHome = useHomeRows(
    isKids ? null : (viewer ?? ""),
    watchable,
    progress,
    viewer !== null && !isKids,
    !watched.isPending,
  );
  const kidsHome = useKidsHomeRows(
    isKids ? viewer : null,
    watchable,
    progress,
    viewer !== null && isKids,
    !watched.isPending,
  );
  const home = isKids ? kidsHome : everyonesHome;
  const isNewToIt =
    isKids && (watched.isFetched || !watched.isPending) && !hasWatchedAnything(progress);
  const hasHero = !isKids || isNewToIt;
  const askToDismiss = useAskToDismiss();
  const holdAGenre = useHoldAGenre();
  const sample = useQuery({
    ...libraryQueries.across(watchable, { search: "", limit: FEATURED_FROM, forHome: true }),
    placeholderData: keepPreviousData,
    enabled: hasHero,
  });
  const featured = useMemo(
    () => (hasHero ? pickFeatured(sample.data ?? [], FEATURED) : NOTHING_FEATURED),
    [hasHero, sample.data],
  );
  const comingUp = useQuery({ ...libraryQueries.comingUp(), enabled: !isKids });
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = isKids ? NOTHING_COMING : (comingUp.data ?? NOTHING_COMING);
  const isReading = home.isReading || isOnItsFirstTry(comingUp);
  const sayReady = useContext(THE_FIRST_SCREEN_IS_READY);
  const wasScrolled = useRef<boolean | null>(null);
  const heroEnds = useRef<number | null>(null);
  const [isHeroInView, setIsHeroInView] = useState(true);
  const isHeroSeen = useRef(true);
  const [openedAt] = useState(() => Date.now());
  const everyTitle = useMemo(
    () => [...(hasHero ? (sample.data ?? []) : []), ...home.rails.flatMap((rail) => rail.items)],
    [hasHero, sample.data, home.rails],
  );
  const fresh = useMemo(() => freshFlags(everyTitle, openedAt), [everyTitle, openedAt]);
  const flagged = useMemo(
    () =>
      everyTitle
        .flatMap((media) => {
          const flag = fresh(media);

          return flag === null ? [] : [`${media.id}=${flag}`];
        })
        .join("|"),
    [everyTitle, fresh],
  );
  const [flags, setFlags] = useState(() => ({ flagged, flagOf: fresh }));

  if (flags.flagged !== flagged) {
    setFlags({ flagged, flagOf: fresh });
  }

  const { flagOf } = flags;

  const withComingUp = useMemo(() => {
    const shelves = home.rails.flatMap((rail): AShelfOf[] =>
      rail.id === RESUMING && upcoming.length > 0
        ? [{ kind: "rail", rail }, { kind: "comingUp" }]
        : [{ kind: "rail", rail }],
    );

    return upcoming.length > 0 && !home.rails.some((rail) => rail.id === RESUMING)
      ? [{ kind: "comingUp" } satisfies AShelfOf, ...shelves]
      : shelves;
  }, [home.rails, upcoming]);
  const isEmpty =
    librariesAre !== "reading" &&
    !isReading &&
    (watchable.length === 0 || isKids || !sample.isPending) &&
    withComingUp.length === 0 &&
    featured.length === 0;

  const renderShelf = useCallback(
    ({ item: shelf }: { item: AShelfOf }) => (
      <AnArrival>
        <AHomeShelf
          shelf={shelf}
          upcoming={upcoming}
          progress={progress}
          today={today}
          onLookAt={onLookAt}
          onLookAtShow={onLookAtShow}
          flagOf={flagOf}
          drawsPosters={isKids}
          {...(askToDismiss === null ? {} : { onDismiss: askToDismiss })}
          {...(holdAGenre === null ? {} : { onHoldGenre: holdAGenre })}
        />
      </AnArrival>
    ),
    [upcoming, progress, today, onLookAt, onLookAtShow, flagOf, askToDismiss, holdAGenre, isKids],
  );

  const tellTabs = useContext(TABS_FOLLOW_SCROLLING);
  const told = useRef({ onScrolled, onScrolledTo, tellTabs });

  useLayoutEffect(() => {
    told.current = { onScrolled, onScrolledTo, tellTabs };
  }, [onScrolled, onScrolledTo, tellTabs]);

  const onScroll = useCallback(({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = nativeEvent.contentOffset.y;
    const isScrolled = y > SCROLLED;
    const isSeen = heroEnds.current === null || y < heroEnds.current - STILL_SEEN_BY;

    told.current.onScrolledTo?.(y);
    told.current.tellTabs?.(y);

    if (isSeen !== isHeroSeen.current) {
      isHeroSeen.current = isSeen;
      setIsHeroInView(isSeen);
    }

    if (isScrolled !== wasScrolled.current) {
      wasScrolled.current = isScrolled;
      told.current.onScrolled?.(isScrolled);
    }
  }, []);

  useEffect(() => {
    if (!isReading) {
      sayReady();
    }
  }, [isReading, sayReady]);

  const { hasMore, isReadingMore, showMore } = home;
  const onEndReached = useCallback(() => {
    if (hasMore && !isReadingMore) {
      showMore();
    }
  }, [hasMore, isReadingMore, showMore]);

  const head = useMemo(
    () => (
      <View style={styles.header}>
        {header}
        {!hasHero ? null : (
          <View
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;

              heroEnds.current = y + height;
            }}
          >
            <AnArrival>
              <TheFeatured
                items={featured}
                isInView={isHeroInView && isOnScreen}
                onShowing={onShowing}
                onWatch={onWatch}
                onLookAt={onLookAt}
                onLookAtShow={onLookAtShow}
              />
            </AnArrival>
          </View>
        )}
        {isReading ? <ASpinner colour={colours.textMuted} /> : null}
      </View>
    ),
    [
      header,
      hasHero,
      featured,
      onShowing,
      onWatch,
      onLookAt,
      onLookAtShow,
      isReading,
      colours.textMuted,
      isHeroInView,
      isOnScreen,
    ],
  );

  const spacing = useMemo(
    () => ({
      gap: 26,
      paddingBottom: room.bottom + SCREEN_EDGE_DRAWN,
      paddingHorizontal: SCREEN_EDGE_DRAWN,
      paddingTop: room.top + UNDER_THE_STATUS_BAR,
    }),
    [room.bottom, room.top],
  );

  return (
    <FlatList
      data={withComingUp}
      scrollEventThrottle={16}
      onScroll={onScroll}
      keyExtractor={keyOfShelf}
      renderItem={renderShelf}
      initialNumToRender={3}
      maxToRenderPerBatch={2}
      windowSize={5}
      ListHeaderComponent={head}
      ListEmptyComponent={
        isEmpty ? (
          isKids ? (
            <ANothingHere
              of={Film}
              title={t("common.nothingToWatchYet")}
              detail={t("common.askTheOwnerToLetYouWatchMore")}
            />
          ) : librariesAre === "missing" ? (
            <ANothingHere
              of={FolderOpen}
              title={t("common.noLibrariesYet")}
              detail={howToFillIt("noLibraries", false)}
            />
          ) : (
            <ANothingHere
              of={Film}
              title={t("common.nothingToWatchYet")}
              detail={howToFillIt("everyLibrary", false)}
            />
          )
        ) : undefined
      }
      ListFooterComponent={isReadingMore ? <ASpinner colour={colours.textMuted} /> : undefined}
      onEndReached={onEndReached}
      onEndReachedThreshold={1.5}
      contentContainerStyle={spacing}
      style={styles.whole}
      keyboardShouldPersistTaps="handled"
    />
  );
};

const TheHome = memo(TheHomePage);

TheHome.displayName = "TheHome";

export { TheHome };
