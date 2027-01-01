import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useWhereTheClockIs } from "@ValenceMobile/hooks/useWhereTheClockIs";
import { CLOCK_LINE } from "@ValenceMobile/platform/CLOCK_LINE";
import { CLOCK_ROW_HIGH } from "@ValenceMobile/platform/CLOCK_ROW_HIGH";
import type { ComponentRef } from "react";
import {
  Animated,
  DeviceEventEmitter,
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { BlurTargetView } from "expo-blur";
import type { FlatList, GestureResponderEvent, ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { SCREEN_EDGE } from "@ValenceMobile/components/Screen/SCREEN_EDGE";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { UNDER_THE_STATUS_BAR } from "@ValenceMobile/components/Screen/UNDER_THE_STATUS_BAR";
import { FIELD_FOCUSED } from "@ValenceMobile/components/Screen/FIELD_FOCUSED";
import { SCROLLED_BY } from "@ValenceMobile/components/Screen/SCROLLED_BY";
import { BRINGS_INTO_VIEW } from "@ValenceMobile/components/Screen/BRINGS_INTO_VIEW";
import { BackArrow } from "@ValenceMobile/components/BackArrow/BackArrow";
import { CARD_SCROLL } from "@ValenceMobile/components/APageStack/CARD_SCROLL";
import { IS_A_CARD } from "@ValenceMobile/components/APageStack/IS_A_CARD";
import { TABS_FOLLOW_SCROLLING } from "@ValenceMobile/components/TheTabs/TABS_FOLLOW_SCROLLING";
import { INSIDE_GAP } from "@ValenceMobile/components/Screen/INSIDE_GAP";
import { RoomForTheKeyboard } from "@ValenceMobile/components/Screen/components/RoomForTheKeyboard/RoomForTheKeyboard";
import { TheTopBar } from "@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar";
import { useNarrowSide } from "@ValenceMobile/components/Screen/useNarrowSide";
import type { ScreenProps } from "@ValenceMobile/components/Screen/Screen.types";

const CLEAR_OF_THE_ARROW = 56;

const UNDER_THE_CLOCK_ARROW = 36;

const CLEAR_OF_THE_CROSS = 72;

const ROOM_FOR_THE_FOOT = 36;

const FOOT_ABOVE_THE_EDGE = 8;

const BAR_REACH = 52;

const PAST_THE_TITLE = 40;

const SCROLLED = 4;

const SETTLES_WITHIN_MS = 1200;

const CORNER_ON_A_CARD = 14;

const ROOM_BELOW_THE_FIELD = 120;

const SPEED_OVER = 100;

const NO_ROWS: readonly number[] = [];

const styles = StyleSheet.create({
  aside: { justifyContent: "center", position: "absolute" },
  centred: { flex: 1, gap: 16, justifyContent: "center" },
  centredScrolling: { flexGrow: 1, justifyContent: "center" },
  corner: { position: "absolute", right: 12 },
  foot: { alignItems: "center", left: SCREEN_EDGE, position: "absolute", right: SCREEN_EDGE },
  inside: { gap: INSIDE_GAP, paddingHorizontal: SCREEN_EDGE },
  row: { paddingHorizontal: SCREEN_EDGE },
  whole: { flex: 1 },
});

/**
 * The ground every screen is drawn on: the theme's own background, and room for whatever the phone
 * has put over the top and bottom of it.
 *
 * The insets are asked for rather than guessed with a fixed inset, because the notch, the status
 * bar and the home indicator are different sizes on every device and a guess is wrong on all but
 * the one it was measured against. That goes for the sides too, where a folding phone runs its
 * status down one edge, so nothing on the page sits under it; a head still runs edge to edge.
 * Where a folding phone keeps its clock at the right of the top row instead, the way back goes up
 * into the empty rest of that row, level with the clock, with the bar's title beside it, and the
 * page starts that much higher.
 *
 * A page that scrolls makes room for the keyboard and, as it opens or as another field is chosen
 * while it is open, scrolls the field being typed in clear of it with room to spare beneath, so the
 * button that follows a field is not left under the keys. An iPhone makes that room itself; Android
 * draws the page on behind the keyboard, so there the page is given as much at its foot as the
 * keyboard covers. Anything on it may ask to be scrolled to
 * the middle of the screen, as a programme's page does for the episode somebody was on.
 *
 * @param children - What is on it.
 * @param head - What runs edge to edge across the top of a page that scrolls, under the clock and
 *   the way back, before the rest of it. Once it has scrolled away, a bar comes in behind the clock
 *   and the way back so nothing scrolls under them. It is told how far the page has scrolled, so it
 *   can answer the page being pulled down past its top.
 * @param title - What the page is about, named in that bar — which a page that scrolls with no head
 *   grows too, once its own title has scrolled up under the way back.
 * @param behind - What is drawn behind all of it, over the page's own colour — the lights behind
 *   the way in.
 * @param foot - What sits at the very bottom of it, whatever is above — the build a way in names.
 * On a page drawn as a card it tells the card whether it is scrolled to its top, so pulling down
 * there drags the card away rather than the page, and it does not stretch down past its top. A
 * flick that carries it up to its top still bounces there, as any page does, and it stops
 * stretching once it has come to rest; a finger that drags it up to its top and keeps pulling
 * carries on by dragging the card.
 *
 * @param corner - What floats in the top right, across from the way back, staying put as it
 *   scrolls.
 * @param isSeeThrough - Whether it leaves its own colour off, because something behind it draws the
 *   ground — the lights the way in keeps lit from one of its screens to the next.
 * @param scrolls - Whether there is more of it than fits.
 * @param goesBackDown - Whether the way back points down, for a page that rose from below.
 * @param risesBesideTheArrow - Whether the page starts level with a way back in the clock's row,
 *   for a page that keeps clear of it on its own.
 * @param onScrolled - Told whether the page has been scrolled from its top, for whatever sits over
 *   it and changes once it has. Under the tabs, the tabs are told how far it has scrolled too, so
 *   they can tuck in as it goes down and come out again as it comes back up.
 * @param centres - Whether the little there is belongs in the middle, which a page that scrolls
 *   keeps until there is more of it than fits. One that does not scroll keeps the same room above
 *   and below, so what is in it sits in the true middle rather than below the way back.
 * @param isNarrow - Whether all of it is narrow and in the middle, as a step of the way in is, so
 *   it keeps the middle of the whole screen rather than making room down a side for what a folding
 *   phone runs down it, which only reaches into a corner such a page leaves empty. On a screen
 *   wider than a phone it keeps to about a phone's width, rather than stretching across it.
 * @param holdsStillWhileItFits - Whether a page that scrolls stays put, rather than bouncing under
 *   the finger, while all of it fits, scrolling only once there is more of it than the screen.
 * @param rows - A long run of rows for a page that scrolls, drawn after what is on it only as they
 *   come near the screen, each the same width as the rest of the page.
 * @param afterRows - What follows those rows.
 * @param aside - A column held still down the left, as wide as it says and that far from the rest,
 *   while everything else scrolls beside it.
 * @param showing - Which of several pages drawn in turn on the one screen is showing, as a card's
 *   parts are, and how far down it is to be shown: the screen goes there as one takes another's
 *   place, and again as more of it is laid out until it can reach it.
 * @param onScrolledTo - Told how far the page is scrolled as it scrolls, for whatever keeps where
 *   each of its pages was left.
 * @param startsAt - How far down a page that scrolls opens, for one somebody comes back to where
 *   they left it: it goes there as it opens, and again as more of it is laid out or the room it
 *   has changes, until it can reach it.
 */
const Screen = ({
  children,
  head,
  title,
  behind,
  foot,
  corner,
  isSeeThrough = false,
  scrolls = false,
  centres = false,
  isNarrow = false,
  holdsStillWhileItFits = false,
  onBack,
  goesBackDown = false,
  risesBesideTheArrow = false,
  onScrolled,
  rows,
  afterRows,
  aside,
  showing,
  onScrolledTo,
  startsAt,
}: ScreenProps) => {
  const colours = useTheColours();
  const room = useSafeAreaInsets();
  const clockTakes = useWhereTheClockIs();
  const isACard = useContext(IS_A_CARD);
  const tellCard = useContext(CARD_SCROLL);
  const tellTabs = useContext(TABS_FOLLOW_SCROLLING);
  const [isAtTop, setIsAtTop] = useState(true);
  const [scrolled] = useState(() => new Animated.Value(0));
  const [headTall, setHeadTall] = useState(0);
  const [isPast, setIsPast] = useState(false);
  const [keyboardCovers, setKeyboardCovers] = useState(0);
  const clearsTheField = useRef<() => void>(() => undefined);
  const hasBar = scrolls && onBack !== undefined && (head !== undefined || title !== undefined);
  const barFrom =
    head === undefined ? PAST_THE_TITLE : Math.max(headTall - room.top - BAR_REACH, 0);
  const ground = {
    backgroundColor: behind === undefined && !isSeeThrough ? colours.surface : "transparent",
  };
  const { height: screenTall } = useWindowDimensions();
  const narrowSide = useNarrowSide();
  const sides = isNarrow
    ? { paddingLeft: narrowSide, paddingRight: narrowSide }
    : {
        paddingLeft:
          SCREEN_EDGE_DRAWN + room.left + (aside === undefined ? 0 : aside.wide + aside.apart),
        paddingRight: SCREEN_EDGE_DRAWN + room.right,
      };
  const isArrowBesideTheClock = clockTakes !== null && onBack !== undefined && !isACard;
  const spacing = {
    paddingBottom: room.bottom + SCREEN_EDGE_DRAWN + (foot === undefined ? 0 : ROOM_FOR_THE_FOOT),
    paddingTop: isArrowBesideTheClock
      ? risesBesideTheArrow
        ? CLOCK_LINE - CLOCK_ROW_HIGH / 2
        : Math.max(room.top + UNDER_THE_STATUS_BAR, CLOCK_LINE + UNDER_THE_CLOCK_ARROW)
      : room.top +
        (onBack === undefined
          ? UNDER_THE_STATUS_BAR
          : isACard
            ? CLEAR_OF_THE_CROSS
            : CLEAR_OF_THE_ARROW),
  };

  const beneath = useRef<ComponentRef<typeof View>>(null);
  const scroller = useRef<ScrollViewInstance>(null);
  const goingTo = useRef<number | null>(null);
  const showingName = showing?.name;
  const showingAt = showing?.at ?? 0;
  const wasShowing = useRef(showingName);

  useLayoutEffect(() => {
    if (showingName === undefined || showingName === wasShowing.current) {
      return undefined;
    }

    wasShowing.current = showingName;
    goingTo.current = showingAt;
    scroller.current?.scrollTo({ y: showingAt, animated: false });

    const settled = setTimeout(() => {
      goingTo.current = null;
    }, SETTLES_WITHIN_MS);

    return () => {
      clearTimeout(settled);
    };
  }, [showingName, showingAt]);
  useLayoutEffect(() => {
    if (startsAt === undefined || startsAt <= 0) {
      return undefined;
    }

    goingTo.current = startsAt;
    scroller.current?.scrollTo({ y: startsAt, animated: false });

    const settled = setTimeout(() => {
      goingTo.current = null;
    }, SETTLES_WITHIN_MS);

    return () => {
      clearTimeout(settled);
    };
  }, [startsAt]);

  const bringIntoView = useCallback(
    (view: ComponentRef<typeof View>) => {
      const inner = scroller.current?.getInnerViewRef() ?? null;

      if (inner === null) {
        return;
      }

      view.measureLayout(inner, (_x, y, _width, tall) => {
        scroller.current?.scrollTo({ y: Math.max(0, y - (screenTall - tall) / 2), animated: true });
      });
    },
    [screenTall],
  );
  const lister = useRef<FlatList<number>>(null);
  const rowCount = rows?.count ?? 0;
  const eachRow = useMemo(
    () => (rowCount === 0 ? NO_ROWS : Array.from({ length: rowCount }, (_, at) => at)),
    [rowCount],
  );
  const isHeadless = head === undefined;
  const latest = useRef({ barFrom, headTall, isHeadless, onScrolled, onScrolledTo });
  const wasScrolled = useRef<boolean | null>(null);
  const wasAtTop = useRef(true);
  const isGliding = useRef(false);
  const isDragging = useRef(false);
  const finger = useRef<{ y: number; at: number }[]>([]);
  const pulledFrom = useRef<number | null>(null);
  const pulledBy = useRef(0);

  useLayoutEffect(() => {
    latest.current = { barFrom, headTall, isHeadless, onScrolled, onScrolledTo };
  });

  const tellScrolled = useCallback(
    (y: number) => {
      const isScrolled = y > SCROLLED;

      latest.current.onScrolledTo?.(y);

      tellTabs?.(y);

      if (tellCard !== null && wasAtTop.current !== y <= 0) {
        wasAtTop.current = y <= 0;
        tellCard.atTop(y <= 0);

        if (!isGliding.current) {
          setIsAtTop(y <= 0);
        }

        if (y <= 0 && isDragging.current && !isGliding.current) {
          pulledFrom.current = finger.current.at(-1)?.y ?? null;
          pulledBy.current = 0;
        }

        if (y > 0 && pulledFrom.current !== null) {
          pulledFrom.current = null;
          tellCard.pullDown(0);
        }
      }

      if (isScrolled !== wasScrolled.current) {
        wasScrolled.current = isScrolled;
        latest.current.onScrolled?.(isScrolled);
      }
    },
    [tellCard, tellTabs],
  );

  const followAlone = useCallback(
    ({ nativeEvent }: { nativeEvent: { contentOffset: { y: number } } }) => {
      tellScrolled(nativeEvent.contentOffset.y);
    },
    [tellScrolled],
  );

  const glides = useMemo(() => {
    const letGo = ({ nativeEvent }: GestureResponderEvent) => {
      const recent = finger.current.filter((one) => nativeEvent.timestamp - one.at <= SPEED_OVER);
      const first = recent[0];
      const last = recent.at(-1);
      const took = first === undefined || last === undefined ? 0 : last.at - first.at;

      if (pulledFrom.current !== null) {
        pulledFrom.current = null;
        tellCard?.letGo(
          pulledBy.current,
          first === undefined || last === undefined || took <= 0 ? 0 : (last.y - first.y) / took,
        );
      }

      finger.current = [];
    };

    return {
      onMomentumScrollBegin: () => {
        isGliding.current = true;
      },
      onMomentumScrollEnd: () => {
        isGliding.current = false;
        setIsAtTop(wasAtTop.current);
      },
      onScrollBeginDrag: () => {
        isGliding.current = false;
        isDragging.current = true;
        setIsAtTop(wasAtTop.current);
      },
      onScrollEndDrag: () => {
        isDragging.current = false;
      },
      onTouchStart: ({ nativeEvent }: GestureResponderEvent) => {
        finger.current = [{ y: nativeEvent.pageY, at: nativeEvent.timestamp }];
      },
      onTouchMove: ({ nativeEvent }: GestureResponderEvent) => {
        finger.current = [
          ...finger.current.filter((one) => nativeEvent.timestamp - one.at <= SPEED_OVER),
          { y: nativeEvent.pageY, at: nativeEvent.timestamp },
        ];

        if (pulledFrom.current !== null) {
          pulledBy.current = Math.max(nativeEvent.pageY - pulledFrom.current, 0);
          tellCard?.pullDown(pulledBy.current);
        }
      },
      onTouchEnd: letGo,
      onTouchCancel: letGo,
    };
  }, [tellCard]);

  const withBar = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrolled } } }], {
        useNativeDriver: true,
      }),
    [scrolled],
  );

  useEffect(() => {
    if (!hasBar) {
      return undefined;
    }

    const following = scrolled.addListener(({ value }) => {
      setIsPast(
        (latest.current.isHeadless || latest.current.headTall > 0) &&
          value > latest.current.barFrom,
      );
      tellScrolled(value);
    });

    return () => {
      scrolled.removeListener(following);
    };
  }, [hasBar, scrolled, tellScrolled]);

  useEffect(() => {
    if (!scrolls) {
      return undefined;
    }

    let keyboardTop: number | null = null;

    const clearTheField = () => {
      const focused = TextInput.State.currentlyFocusedInput() ?? null;
      const list = scroller.current ?? lister.current?.getNativeScrollRef() ?? null;
      const inside = list?.getInnerViewRef() ?? null;
      const top = keyboardTop;

      if (focused === null || list === null || inside === null || top === null) {
        return;
      }

      focused.measureLayout(
        inside,
        (_left, fieldTop, _width, tall) => {
          inside.measureInWindow((_insideLeft, insideTop) => {
            list.measureInWindow((_listLeft, listTop) => {
              const over = insideTop + fieldTop + tall + ROOM_BELOW_THE_FIELD - top;

              if (over > 0) {
                list.scrollTo({ y: listTop - insideTop + over, animated: true });
              }
            });
          });
        },
        () => undefined,
      );
    };

    const shown = Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) => {
      keyboardTop = endCoordinates.screenY;

      if (Platform.OS === "android") {
        const list = scroller.current ?? lister.current?.getNativeScrollRef() ?? null;

        list?.measureInWindow((_left, listTop, _width, tall) => {
          setKeyboardCovers(Math.max(listTop + tall - endCoordinates.screenY, 0));
        });
      }

      clearTheField();
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      keyboardTop = null;
      setKeyboardCovers(0);
    });
    const focused = DeviceEventEmitter.addListener(FIELD_FOCUSED, clearTheField);

    clearsTheField.current = clearTheField;

    return () => {
      clearsTheField.current = () => undefined;
      shown.remove();
      hidden.remove();
      focused.remove();
    };
  }, [scrolls]);

  const onRoomMade = useCallback(() => {
    clearsTheField.current();
  }, []);

  const overTheKeyboard =
    Platform.OS === "android" ? (
      <RoomForTheKeyboard
        tall={keyboardCovers}
        isEasedIn={centres}
        isAfterAGap={head === undefined && rows === undefined}
        onMade={onRoomMade}
      />
    ) : null;

  const atTheFoot =
    foot === undefined ? null : (
      <View
        style={[
          styles.foot,
          {
            bottom: room.bottom + FOOT_ABOVE_THE_EDGE,
            left: sides.paddingLeft,
            right: sides.paddingRight,
          },
        ]}
      >
        {foot}
      </View>
    );

  const scrolling = {
    style: [styles.whole, ground],
    showsVerticalScrollIndicator: false,
    scrollEventThrottle: 16,
    automaticallyAdjustKeyboardInsets: true,
    alwaysBounceVertical: !holdsStillWhileItFits,
    keyboardShouldPersistTaps: "handled",
    ...(startsAt === undefined ? {} : { contentOffset: { x: 0, y: startsAt } }),
    keyboardDismissMode: "interactive",
    ...(hasBar
      ? { onScroll: withBar }
      : onScrolled === undefined &&
          onScrolledTo === undefined &&
          tellCard === null &&
          tellTabs === null
        ? {}
        : { onScroll: followAlone }),
    ...(showing === undefined && startsAt === undefined
      ? {}
      : {
          onContentSizeChange: (_wide: number, tall: number) => {
            const target = goingTo.current;

            if (target === null) {
              return;
            }

            scroller.current?.scrollTo({ y: target, animated: false });

            if (tall >= target + screenTall) {
              goingTo.current = null;
            }
          },
          onLayout: () => {
            if (goingTo.current !== null) {
              scroller.current?.scrollTo({ y: goingTo.current, animated: false });
            }
          },
        }),
    ...(tellCard === null ? {} : glides),
    bounces: tellCard === null || !isAtTop,
  } as const;

  const headOnTop =
    head === undefined ? null : (
      <View
        onLayout={({ nativeEvent }) => {
          setHeadTall(nativeEvent.layout.height);
        }}
      >
        <SCROLLED_BY.Provider value={hasBar ? scrolled : null}>{head}</SCROLLED_BY.Provider>
      </View>
    );

  const page =
    scrolls && rows !== undefined ? (
      <Animated.FlatList
        ref={lister}
        {...scrolling}
        data={eachRow}
        extraData={rows}
        keyExtractor={(at) => rows.keyOf(at)}
        renderItem={({ item: at }) => (
          <View
            style={[
              styles.row,
              sides,
              at > 0 && rows.apart !== undefined && { paddingTop: rows.apart },
            ]}
          >
            {rows.draw(at)}
          </View>
        )}
        contentContainerStyle={
          head === undefined ? spacing : { paddingBottom: spacing.paddingBottom }
        }
        ListHeaderComponent={
          <>
            {headOnTop}
            <View style={[styles.inside, sides]}>
              {children}
              {rowCount > 0 ? <View /> : null}
            </View>
          </>
        }
        ListFooterComponent={
          <>
            {afterRows === undefined ? null : (
              <View style={[styles.inside, sides]}>
                <View />
                {afterRows}
              </View>
            )}
            {overTheKeyboard}
            {atTheFoot}
          </>
        }
      />
    ) : scrolls ? (
      <BRINGS_INTO_VIEW.Provider value={bringIntoView}>
        <Animated.ScrollView
          ref={scroller}
          {...scrolling}
          contentContainerStyle={
            head === undefined
              ? [styles.inside, sides, spacing, centres && styles.centredScrolling]
              : { paddingBottom: spacing.paddingBottom }
          }
        >
          {head === undefined ? (
            children
          ) : (
            <>
              {headOnTop}
              <View style={[styles.inside, sides]}>{children}</View>
            </>
          )}
          {overTheKeyboard}
          {atTheFoot}
        </Animated.ScrollView>
      </BRINGS_INTO_VIEW.Provider>
    ) : (
      <View
        style={[
          styles.whole,
          ground,
          styles.inside,
          sides,
          centres
            ? { paddingVertical: Math.max(spacing.paddingTop, spacing.paddingBottom) }
            : spacing,
          centres && styles.centred,
        ]}
      >
        {children}
        {atTheFoot}
      </View>
    );

  if (onBack === undefined && behind === undefined && aside === undefined) {
    return page;
  }

  return (
    <View style={[styles.whole, isSeeThrough ? null : { backgroundColor: colours.surface }]}>
      <BlurTargetView
        ref={beneath}
        style={[styles.whole, isSeeThrough ? null : { backgroundColor: colours.surface }]}
      >
        {behind}
        {page}
      </BlurTargetView>
      {aside === undefined ? null : (
        <View
          pointerEvents="box-none"
          style={[
            styles.aside,
            {
              bottom: spacing.paddingBottom,
              left: SCREEN_EDGE_DRAWN + room.left,
              top: spacing.paddingTop,
              width: aside.wide,
            },
          ]}
        >
          {aside.drawn}
        </View>
      )}
      {hasBar ? (
        <TheTopBar
          over={beneath}
          title={title}
          scrolled={scrolled}
          from={barFrom}
          isPast={isPast}
          clockTakes={isArrowBesideTheClock ? clockTakes : null}
        />
      ) : null}
      {onBack === undefined ? null : (
        <BackArrow
          onBack={onBack}
          pointsDown={goesBackDown}
          isBesideTheClock={isArrowBesideTheClock}
        />
      )}
      {corner === undefined ? null : (
        <View style={[styles.corner, { top: isACard ? CORNER_ON_A_CARD : room.top + 4 }]}>
          {corner}
        </View>
      )}
    </View>
  );
};

Screen.displayName = "Screen";

export { Screen };
