import { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { IS_SHUT_AWAY } from "@ValenceMobile/components/SignedIn/IS_SHUT_AWAY";
import { SHEETS_UP } from "@ValenceMobile/components/ABottomSheet/SHEETS_UP";
import { SHEETS_LEAVING } from "@ValenceMobile/components/ABottomSheet/SHEETS_LEAVING";
import { X } from "@keyline-icons/react-native";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import * as Haptics from "expo-haptics";
import { EASINGS } from "@ValenceMobile/theme/EASINGS";
import type { GestureResponderEvent, ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import { ABlur } from "@ValenceMobile/components/ABlur/ABlur";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { Words } from "@ValenceMobile/components/Words/Words";
import { SPRINGS } from "@ValenceMobile/theme/SPRINGS";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { ABottomSheetProps } from "@ValenceMobile/components/ABottomSheet/ABottomSheet.types";
import { t } from "@ValenceI18n/t";

const ROUND = 28;

const LETS_GO_PAST = 110;

const LETS_GO_FASTER_THAN = 1.1;

const TALLEST = 0.85;

const WIDEST = 600;

const styles = StyleSheet.create({
  dim: { backgroundColor: "rgba(0, 0, 0, 0.4)" },
  floats: { alignSelf: "center", borderRadius: ROUND },
  grip: { alignItems: "center", paddingBottom: 6, paddingTop: 10 },
  handle: { borderRadius: 3, height: 5, width: 38 },
  head: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingBottom: 12,
    paddingTop: 2,
  },
  rises: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: ROUND,
    borderTopRightRadius: ROUND,
    overflow: "hidden",
  },
  tint: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  title: { flex: 1 },
});

/**
 * A sheet that rises from the foot of the screen only as far as what it holds, as a music app's
 * connect sheet does, rather than covering the page: the page stays in sight, dimmed, above it.
 * It is frosted glass, as the player's panels are, so the page shows through it blurred, with what
 * it is for across its top beside a way to put it away. It rises above the keyboard when something
 * in it is being typed into. The same on both phones, since it is drawn here rather than by
 * either system. On a screen as wide as a tablet's it keeps to a card in the middle, clear of the
 * foot of the screen and round at every corner, rather than stretching from edge to edge.
 *
 * A press on the dimmed page puts it away, and so does dragging it down by its top past a little
 * way or flicking it; let go short of that and it springs back. While it is up the page beneath is
 * told so, since the sheet is drawn in a window of its own but its touches still pass through the
 * page, which would otherwise take a swipe on the sheet for one on itself and slide away under it.
 *
 * Where what it is drawn over is shut away, as everything is once screen time is up, it goes at
 * once and its owner is told to put it away, since a sheet is a window above the app that no cover
 * drawn in the app can lie over.
 *
 * @param isOpen - Whether it is out.
 * @param label - What it is for, for anybody who cannot see it.
 * @param title - What it says at its top, where it says anything.
 * @param closeLabel - What the way to put it away is called, for anybody who cannot see it.
 * @param onClose - Told to put it away.
 * @param isTall - Whether it rises as far as it may whatever it holds, for something that scrolls.
 * @param tallest - How much of the screen it may rise to, as a share, where it should stop short of
 *   the usual.
 * @param isDraggedAnywhere - Whether a drag down anywhere on it puts it away, rather than only one
 *   by its top, for a sheet whose contents do not scroll: a touch nothing in it takes is the
 *   sheet's from the start, and one a button took is handed over once it turns into a drag down.
 * @param children - What it holds.
 */
const ABottomSheet = ({
  isOpen,
  label,
  title,
  closeLabel = t("common.close"),
  onClose,
  isTall = false,
  children,
  tallest = TALLEST,
  isDraggedAnywhere = false,
}: ABottomSheetProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const room = useSafeAreaInsets();
  const isStill = usePrefersStillness();
  const { height, width } = useWindowDimensions();
  const isFloating = width >= WIDEST + SCREEN_EDGE_DRAWN * 2;
  const isShutAway = useContext(IS_SHUT_AWAY);
  const isUp = isOpen && !isShutAway;
  const [isShowing, setIsShowing] = useState(isUp);
  const sheet = useId();

  useEffect(() => {
    if (!isShowing) {
      return;
    }

    SHEETS_UP.add(sheet);

    return () => {
      SHEETS_UP.delete(sheet);
    };
  }, [isShowing, sheet]);

  const wasOpen = useRef(isUp);

  useLayoutEffect(() => {
    if (isUp) {
      SHEETS_LEAVING.delete(sheet);
    } else if (wasOpen.current) {
      SHEETS_LEAVING.add(sheet);
    }

    wasOpen.current = isUp;
  }, [isUp, sheet]);

  useEffect(() => {
    if (!isShowing && Platform.OS !== "ios") {
      SHEETS_LEAVING.delete(sheet);
    }
  }, [isShowing, sheet]);

  useEffect(
    () => () => {
      SHEETS_LEAVING.delete(sheet);
    },
    [sheet],
  );
  const [lowered] = useState(() => new Animated.Value(height));
  const [dimmed] = useState(() => new Animated.Value(0));
  const [latest] = useState(() => new Map([["onClose", onClose]]));

  useEffect(() => {
    latest.set("onClose", onClose);
  });

  useEffect(() => {
    if (isOpen && isShutAway) {
      latest.get("onClose")?.();
    }
  }, [isOpen, isShutAway, latest]);

  useEffect(() => {
    if (isUp) {
      setIsShowing(true);
      lowered.setValue(height);

      if (isStill) {
        lowered.setValue(0);
        dimmed.setValue(1);

        return;
      }

      Animated.parallel([
        Animated.spring(lowered, { ...SPRINGS.rise, toValue: 0, useNativeDriver: true }),
        Animated.timing(dimmed, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();

      return;
    }

    Animated.parallel([
      Animated.timing(lowered, {
        toValue: height,
        duration: isStill ? 0 : 220,
        easing: EASINGS.drawer,
        useNativeDriver: true,
      }),
      Animated.timing(dimmed, {
        toValue: 0,
        duration: isStill ? 0 : 200,
        easing: EASINGS.out,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setIsShowing(false);
      }
    });
  }, [isUp, isStill, height, lowered, dimmed]);

  const grab = useRef({ fromX: 0, fromY: 0, at: 0, when: 0, speed: 0 });
  const isOpenNow = useRef(isUp);

  useEffect(() => {
    isOpenNow.current = isUp;
  }, [isUp]);

  /**
   * Whether this sheet takes a drag now: only while it is open rather than sinking away, and only
   * the sheet on top, since a sheet opened from inside another is still inside it as far as touches
   * go, and the one beneath would otherwise take a drag meant for the one above.
   *
   * @returns Whether it does.
   */
  const takes = (): boolean => isOpenNow.current && [...SHEETS_UP].at(-1) === sheet;

  const settle = (velocity = 0) => {
    Animated.spring(lowered, {
      ...SPRINGS.rise,
      velocity,
      toValue: 0,
      useNativeDriver: true,
    }).start();
  };

  const drag: ViewProps = {
    onStartShouldSetResponderCapture: ({ nativeEvent }: GestureResponderEvent) => {
      grab.current = {
        fromX: nativeEvent.pageX,
        fromY: nativeEvent.pageY,
        at: nativeEvent.pageY,
        when: nativeEvent.timestamp,
        speed: 0,
      };

      return false;
    },
    onStartShouldSetResponder: takes,
    onMoveShouldSetResponder: (event?: GestureResponderEvent) => {
      if (event === undefined || !takes()) {
        return false;
      }

      const down = event.nativeEvent.pageY - grab.current.fromY;

      return down > 6 && down > Math.abs(event.nativeEvent.pageX - grab.current.fromX);
    },
    onResponderMove: ({ nativeEvent }: GestureResponderEvent) => {
      const was = grab.current;
      const elapsed = nativeEvent.timestamp - was.when;

      grab.current = {
        ...was,
        at: nativeEvent.pageY,
        when: nativeEvent.timestamp,
        speed: elapsed > 0 ? (nativeEvent.pageY - was.at) / elapsed : was.speed,
      };
      lowered.setValue(Math.max(0, nativeEvent.pageY - was.fromY));
    },
    onResponderRelease: () => {
      const { at, fromY, speed } = grab.current;

      if (at - fromY > LETS_GO_PAST || speed > LETS_GO_FASTER_THAN) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        latest.get("onClose")?.();

        return;
      }

      settle(speed * 1000);
    },
    onResponderTerminate: () => {
      settle();
    },
  };

  return (
    <Modal
      visible={isShowing && !isShutAway}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={() => {
        SHEETS_LEAVING.delete(sheet);
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: dimmed }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
          onPress={onClose}
        />
      </Animated.View>
      <KeyboardAvoidingView
        style={styles.rises}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        pointerEvents="box-none"
      >
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={label}
          {...(isDraggedAnywhere ? drag : {})}
          style={[
            styles.sheet,
            isFloating && styles.floats,
            {
              maxHeight: height * tallest,
              height: isTall ? height * tallest : undefined,
              ...(isFloating
                ? { marginBottom: Math.max(room.bottom, SCREEN_EDGE_DRAWN), width: WIDEST }
                : {}),
              paddingBottom: isFloating
                ? SCREEN_EDGE_DRAWN
                : Math.max(room.bottom, SCREEN_EDGE_DRAWN),
              paddingLeft: Math.max(SCREEN_EDGE_DRAWN, room.left),
              paddingRight: Math.max(SCREEN_EDGE_DRAWN, room.right),
              transform: [{ translateY: lowered }],
            },
          ]}
        >
          <ABlur isDark={isDark} changesOver={0} />
          <View
            style={[
              styles.tint,
              { backgroundColor: withAlpha(colours.surface, isDark ? 0.45 : 0.55) },
            ]}
            pointerEvents="none"
          />
          <View {...(isDraggedAnywhere ? {} : drag)}>
            <View style={styles.grip}>
              <View style={[styles.handle, { backgroundColor: withAlpha(colours.text, 0.28) }]} />
            </View>
            {title === undefined ? null : (
              <View style={styles.head}>
                <View style={styles.title}>
                  <Words size="heading" lines={1}>
                    {title}
                  </Words>
                </View>
                <Button tone="bare" label={closeLabel} onPress={onClose}>
                  <Icon of={X} size={22} colour={colours.text} />
                </Button>
              </View>
            )}
          </View>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

ABottomSheet.displayName = "ABottomSheet";

export { ABottomSheet };
