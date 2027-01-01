import { hasWatchedAnything } from "@ValenceClient/playback/hasWatchedAnything";
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RESUMING } from "@ValenceClient/library/groupIntoRails";
import { useAskToDismiss } from "@ValenceNative/library/useAskToDismiss";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useHomeRows } from "@ValenceClient/library/useHomeRows";
import { useKidsHomeRows } from "@ValenceClient/library/useKidsHomeRows";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { pickFeatured } from "@ValenceClient/library/pickFeatured";
import { resumeFor } from "@ValenceClient/playback/resumeFor";
import { Hero } from "@ValenceTv/components/Hero/Hero";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import { Shelf } from "@ValenceTv/components/Shelf/Shelf";
import { FavouritesShelf } from "@ValenceTv/components/FavouritesShelf/FavouritesShelf";
import { useProgress } from "@ValenceTv/library/useProgress";
import { useRoomToFill } from "@ValenceTv/layout/useRoomToFill";
import { putOnTheTopShelf } from "@ValenceTv/platform/putOnTheTopShelf";
import { putOnWatchNext } from "@ValenceTv/platform/putOnWatchNext";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { UNDER_THE_BAR } from "@ValenceTv/theme/UNDER_THE_BAR";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { HomeProps } from "@ValenceTv/screens/Home/Home.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const HERO_SAMPLE = 40;

const HERO_TURNS = 5;

const ASKS_WITHIN_SCREENS = 1.5;

const HEARS_SCROLL_EVERY_MS = 250;

const SETTLES_ON_THE_TOP_MS = 80;

const WATCH_NEXT_MOVES_EVERY_SECONDS = 300;

/**
 * The front page: a handful of titles taking turns across the whole screen, and beneath them the
 * same shelves the web's front page has — what this viewer is part-way through, what is new, what
 * is well thought of, then a shelf for every genre — asked for a few at a time as the remote moves
 * down towards them. Beneath the first shelf sits what this viewer has kept.
 *
 * Its shelf of what has just arrived is handed to the television too, for the row it shows above
 * Valence on the Home screen. A kids’ profile hands it what it is carrying on with instead, or else
 * its first shelf, or an empty row where it has neither, so the row never keeps whatever somebody
 * else was offered.
 *
 * Nothing is drawn until it is known whose profile is watching, so a kids’ profile never glimpses
 * the grown-up page first. Nor is anything drawn until the titles for the top are known as well as
 * the first shelves, so the shelves are not drawn first and then pushed down the screen by the hero
 * arriving above them. Only the first time: the libraries changing later keeps the titles at the
 * top until the new ones arrive. Coming back up onto the hero's buttons scrolls the page back to the
 * top, so the hero is seen whole rather than half off the screen above. It waits until the remote has
 * settled there: closing the player can land it on Play for an instant on its way back to its card.
 *
 * It is drawn again only when what it is handed changes, not whenever the screen around it is: it
 * stays mounted beneath the other parts, and every move along the bar would otherwise draw every
 * shelf and card on it again.
 *
 * The page is one scroll of shelves rather than a list that builds rows as they come near: the
 * television's lists hold the remote back until the next row is built, which a quick run down the
 * page outruns. Each shelf builds its own cards as the remote nears them instead. More shelves are
 * asked for once the end of the page is within a screen and a half.
 *
 * A kids’ profile has a front page of its own, as on the web: the programmes it watches most drawn
 * round and large, what it is carrying on with, its favourite programmes, its collections and its
 * animation and family films on posters, with nothing kept beneath the first shelf, and a hero only
 * until it has watched a minute of something. What it is carrying on with is drawn with each programme's own
 * picture, and a favourite programme's shelf names its episodes and plays the one chosen, from where
 * it was left. With no hero the first shelf sits beneath the bar, and pressing up from it goes to the
 * bar's Home tab, as it does from the top of any page.
 *
 * @param viewerId - Whose front page it is.
 * @param watchable - The libraries holding something to watch.
 * @param onOpen - Told to open a title's page.
 * @param onPlay - Told to play a title, and from where.
 * @param isCovered - Whether another page is over the front page, which stops its preview.
 * @param onFeature - Told which title the top of the page is showing.
 * @param upTo - The bar along the top, which pressing up from the top of the page goes to.
 * @param playRef - Handed the hero's Play button, which pressing down from the bar goes to, as does
 *   pressing up from anywhere along the first shelf.
 * @param onLeaveTheTop - Told whether the remote has gone down from the top of the page, so the bar
 *   can get out of the way of what scrolls up beneath it, and come back with the top.
 * @param isHeldBack - Whether to wait before drawing anything, while somebody's face is still
 *   flying into the bar as they sign in; what it needs is asked for all the same.
 */
const HomePage = ({
  viewerId,
  watchable,
  onOpen,
  onPlay,
  isCovered,
  onFeature,
  upTo,
  playRef,
  onLeaveTheTop,
  isHeldBack,
}: HomeProps) => {
  const { progress, isKnown } = useProgress();
  const [play, setPlay] = useState<View | null>(null);
  const handPlay = useCallback(
    (element: View | null) => {
      setPlay(element);
      playRef(element);
    },
    [playRef],
  );
  const isKids = useIsWatchingKids();
  const isProfileKnown = !useQuery(profileQueries.watching()).isPending;
  const isEveryones = isProfileKnown && !isKids;
  const everyonesHome = useHomeRows(
    isEveryones ? viewerId : null,
    watchable,
    progress,
    isEveryones,
    isKnown,
  );
  const kidsHome = useKidsHomeRows(isKids ? viewerId : null, watchable, progress, isKids, isKnown);
  const home = isKids ? kidsHome : everyonesHome;
  const hasHero = isEveryones || (isKids && isKnown && !hasWatchedAnything(progress));
  const askToDismiss = useAskToDismiss();

  const sample = useQuery({
    ...libraryQueries.across(watchable, { search: "", limit: HERO_SAMPLE, forHome: true }),
    enabled: hasHero && watchable.length > 0,
    placeholderData: keepPreviousData,
  });

  const room = useRoomToFill();
  const list = useRef<ScrollView>(null);
  const isAsking = useRef(false);
  const isStill = useKeepsStill();

  const goingUp = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showTheTop = useCallback(() => {
    clearTimeout(goingUp.current);
    goingUp.current = setTimeout(() => {
      onLeaveTheTop(false);
      list.current?.scrollTo({ y: 0, animated: !isStill });
    }, SETTLES_ON_THE_TOP_MS);
  }, [isStill, onLeaveTheTop]);

  useEffect(
    () => () => {
      clearTimeout(goingUp.current);
    },
    [],
  );

  const reachedTheTop = useCallback(() => {
    onLeaveTheTop(false);
  }, [onLeaveTheTop]);

  const wentDown = useCallback(() => {
    clearTimeout(goingUp.current);
    onLeaveTheTop(true);
  }, [onLeaveTheTop]);

  const resume = useCallback(
    (media: MediaSummary) => {
      onPlay(media, resumeFor(progress, media.id) ?? 0);
    },
    [onPlay, progress],
  );

  const { hasMore, isReadingMore, showMore } = home;

  const railCount = home.rails.length;

  useEffect(() => {
    isAsking.current = isReadingMore;
  }, [isReadingMore, railCount]);

  const askNearTheEnd = useCallback(
    (seen: number, tall: number, window: number) => {
      if (hasMore && !isAsking.current && tall - seen < window * (1 + ASKS_WITHIN_SCREENS)) {
        isAsking.current = true;
        showMore();
      }
    },
    [hasMore, showMore],
  );

  const heardScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;

      askNearTheEnd(contentOffset.y, contentSize.height, layoutMeasurement.height);
    },
    [askNearTheEnd],
  );

  const arrivals = home.rails.find((rail) => rail.id === "recent")?.items;
  const resuming = home.rails.find((rail) => rail.id === RESUMING)?.items;
  const kidsShelf =
    home.isReading && home.rails.length === 0
      ? undefined
      : (resuming ?? home.rails[0]?.items ?? []);
  const topShelf = isKids ? kidsShelf : arrivals?.length === 0 ? undefined : arrivals;
  const shelved = useRef("");
  const nextUp = useRef("");

  useEffect(() => {
    const ids = (topShelf ?? []).map((media) => media.id).join();
    const shelf = `${isKids ? "kids" : "everyone"}:${ids}`;

    if (topShelf !== undefined && shelf !== shelved.current) {
      shelved.current = shelf;
      putOnTheTopShelf(topShelf);
    }

    const partWay = (resuming ?? [])
      .map((media) => {
        const at = progress.get(media.id)?.positionSeconds ?? 0;

        return `${media.id}@${String(Math.floor(at / WATCH_NEXT_MOVES_EVERY_SECONDS))}`;
      })
      .join();

    if ((resuming !== undefined || (isKnown && !home.isReading)) && partWay !== nextUp.current) {
      nextUp.current = partWay;
      putOnWatchNext(resuming ?? [], progress);
    }
  });

  const featured = useMemo(
    () => (hasHero ? pickFeatured(sample.data ?? [], HERO_TURNS) : []),
    [hasHero, sample.data],
  );
  const kept = useQuery(viewingQueries.favourites(isEveryones ? viewerId : null));
  const hasFavourites = isEveryones && (kept.data ?? []).length > 0;

  if (isHeldBack) {
    return <View style={styles.page} />;
  }

  if (
    !isProfileKnown ||
    (home.isReading && home.rails.length === 0) ||
    (hasHero && sample.isPending && watchable.length > 0)
  ) {
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" color={tokens.colours.text} />
      </View>
    );
  }

  if (home.rails.length === 0 && !hasFavourites) {
    return (
      <View style={styles.waiting}>
        <Text style={styles.empty}>{t("common.nothingToWatchYet")}</Text>
      </View>
    );
  }

  return (
    <View style={styles.page} onLayout={room.onLayout}>
      {room.height === null ? null : (
        <ScrollView
          ref={list}
          {...roomAtTheEdge("down")}
          style={{ height: room.height }}
          contentContainerStyle={[styles.inside, featured.length === 0 && styles.underTheBar]}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={HEARS_SCROLL_EVERY_MS}
          onScroll={heardScroll}
          onContentSizeChange={(_, tall) => {
            askNearTheEnd(0, tall, room.height ?? 0);
          }}
        >
          {featured.length === 0 ? null : (
            <Hero
              items={featured}
              progress={progress}
              isCovered={isCovered}
              onPlay={onPlay}
              onInspect={onOpen}
              onFeature={onFeature}
              upTo={upTo}
              onReached={showTheTop}
              playRef={handPlay}
            />
          )}

          {home.rails.length === 0 && !isKids ? (
            <FavouritesShelf
              viewerId={viewerId}
              watchable={watchable}
              progress={progress}
              onOpen={onOpen}
              onFocus={featured.length === 0 ? reachedTheTop : wentDown}
            />
          ) : null}

          {home.rails.map((rail, at) => {
            const areProgrammes = isKids && rail.standsForShows === true;
            const playsEpisodes = rail.id === RESUMING || rail.showOf !== undefined;
            const isRound = rail.isRound === true;
            const isPosters = isKids && !isRound && !playsEpisodes;

            return (
              <Fragment key={rail.id}>
                <Shelf
                  title={rail.title}
                  items={rail.items}
                  progress={progress}
                  areEpisodes={playsEpisodes && !areProgrammes}
                  areProgrammes={areProgrammes}
                  {...(isPosters ? { shape: "poster" as const } : {})}
                  isRound={isRound}
                  isUrgent={at === 0}
                  onFocus={at === 0 && featured.length === 0 ? reachedTheTop : wentDown}
                  onOpen={playsEpisodes && !isRound ? resume : onOpen}
                  {...(askToDismiss === null || rail.id !== RESUMING
                    ? {}
                    : { onHold: askToDismiss })}
                  {...(at === 0 ? { upTo: play ?? upTo } : {})}
                />

                {at === 0 && !isKids ? (
                  <FavouritesShelf
                    viewerId={viewerId}
                    watchable={watchable}
                    progress={progress}
                    onOpen={onOpen}
                    onFocus={wentDown}
                  />
                ) : null}
              </Fragment>
            );
          })}

          {isReadingMore ? (
            <ActivityIndicator style={styles.more} color={tokens.colours.muted} />
          ) : null}
        </ScrollView>
      )}
    </View>
  );
};

const Home = memo(HomePage);

Home.displayName = "Home";

const styles = StyleSheet.create({
  page: { flex: 1 },
  inside: { gap: tokens.space.sm, paddingBottom: tokens.space.xl },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  more: { marginVertical: tokens.space.lg },
  underTheBar: { paddingTop: UNDER_THE_BAR },
});

export { Home };
