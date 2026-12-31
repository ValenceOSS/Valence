import { useEffect, useRef, useState } from "react";
import { Modal, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "@keyline-icons/react-native";
import { AGlassCircle } from "@ValenceMobile/components/AGlassCircle/AGlassCircle";
import { Words } from "@ValenceMobile/components/Words/Words";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import type { AFloatingCardProps } from "@ValenceMobile/components/AFloatingCard/AFloatingCard.types";
import { t } from "@ValenceI18n/t";

const CARD_MARGIN = 10;

const CARD_CORNER = 44;

const OPENS_OVER = 360;

const CLOSES_OVER = 300;

const MOTION = Easing.bezier(0.32, 0.72, 0, 1);

const styles = StyleSheet.create({
  card: {
    borderCurve: "continuous",
    borderRadius: CARD_CORNER,
    gap: 18,
    paddingBottom: 22,
    paddingHorizontal: 20,
    paddingTop: 22,
    position: "absolute",
  },
  dim: { backgroundColor: "rgba(0, 0, 0, 0.28)" },
  head: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
  title: { flexShrink: 1 },
});

/**
 * A card that floats up over whatever is behind it rather than sliding in as a sheet: what is
 * behind blurs and dims away as the card rises into the lower half of the screen, its corners as
 * round as the phone's own, with its name large across its top beside a way to put it away and
 * anything that should stay along its foot. Putting it away runs the same the other way, and it
 * says once it has gone; something can be drawn over everything while it is out, such as a face
 * flying between the card and the page.
 *
 * @param isOpen - Whether it is out; it rises when this turns on and leaves when it turns off.
 * @param title - What it is for.
 * @param onClose - Told somebody wants it put away.
 * @param onGone - Told once it has finished leaving.
 * @param footer - What stays along its foot.
 * @param over - What is drawn over everything, card and all, while it is out.
 * @param children - What it holds.
 */
const AFloatingCard = ({
  isOpen,
  title,
  onClose,
  onGone,
  footer,
  over,
  children,
}: AFloatingCardProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const isStill = usePrefersStillness();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [isMounted, setIsMounted] = useState(isOpen);
  const shown = useSharedValue(0);
  const latestOnGone = useRef(onGone);

  useEffect(() => {
    latestOnGone.current = onGone;
  });

  if (isOpen && !isMounted) {
    setIsMounted(true);
  }

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    const finish = () => {
      setIsMounted(false);
      latestOnGone.current?.();
    };

    shown.set(
      withTiming(
        isOpen ? 1 : 0,
        { duration: isStill ? 0 : isOpen ? OPENS_OVER : CLOSES_OVER, easing: MOTION },
        (isDone) => {
          "worklet";

          if (isDone === true && !isOpen) {
            scheduleOnRN(finish);
          }
        },
      ),
    );
  }, [isOpen, isMounted, isStill, shown]);

  const behind = useAnimatedStyle(() => ({ opacity: shown.get() }));

  const rising = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [
      { translateY: interpolate(shown.get(), [0, 1], [48, 0]) },
      { scale: interpolate(shown.get(), [0, 1], [0.94, 1]) },
    ],
  }));

  if (!isMounted) {
    return null;
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <Animated.View style={[StyleSheet.absoluteFill, behind]}>
        <BlurView tint={isDark ? "dark" : "light"} intensity={60} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, styles.dim]} />
      </Animated.View>

      <Animated.View
        style={[
          styles.card,
          rising,
          {
            backgroundColor: isDark ? "#19191b" : "#ffffff",
            bottom: Math.max(insets.bottom, CARD_MARGIN),
            left: CARD_MARGIN,
            width: width - CARD_MARGIN * 2,
          },
        ]}
      >
        <View style={styles.head}>
          <View style={styles.title}>
            <Words size="title" lines={1}>
              {title}
            </Words>
          </View>
          <AGlassCircle of={X} label={t("common.close")} onPress={onClose} />
        </View>

        {children}

        {footer}
      </Animated.View>

      {over}
    </Modal>
  );
};

AFloatingCard.displayName = "AFloatingCard";

export { AFloatingCard };
