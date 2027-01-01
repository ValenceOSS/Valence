import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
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
import { SITS_ON_RAISED } from "@ValenceMobile/components/AFloatingCard/SITS_ON_RAISED";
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
 * A card that floats over the lower half of the screen, its corners as round as the phone's own, with
 * its name large across its top beside a way to put it away and anything that should stay along its
 * foot. It slides up whole from below the screen while what is behind dims, and putting it away slides
 * it back down; it is never see-through on the way, so nothing behind it shows through its words.
 * Pressing anywhere outside it puts it away too.
 *
 * @param isOpen - Whether it is out; it rises when this turns on and leaves when it turns off.
 * @param title - What it is for.
 * @param onClose - Told somebody wants it put away.
 * @param footer - What stays along its foot.
 * @param children - What it holds.
 */
const AFloatingCard = ({ isOpen, title, onClose, footer, children }: AFloatingCardProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const isStill = usePrefersStillness();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const [isMounted, setIsMounted] = useState(isOpen);
  const shown = useSharedValue(0);
  const tall = useSharedValue(height);
  const foot = Math.max(insets.bottom, CARD_MARGIN);

  if (isOpen && !isMounted) {
    setIsMounted(true);
  }

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    shown.set(
      withTiming(
        isOpen ? 1 : 0,
        { duration: isStill ? 0 : isOpen ? OPENS_OVER : CLOSES_OVER, easing: MOTION },
        (isDone) => {
          "worklet";

          if (isDone === true && !isOpen) {
            scheduleOnRN(setIsMounted, false);
          }
        },
      ),
    );
  }, [isOpen, isMounted, isStill, shown]);

  const behind = useAnimatedStyle(() => ({ opacity: shown.get() }));

  const rising = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(shown.get(), [0, 1], [tall.get() + foot, 0]) }],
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
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
          onPress={onClose}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.card,
          rising,
          {
            backgroundColor: isDark ? "#19191b" : "#ffffff",
            bottom: foot,
            left: CARD_MARGIN,
            width: width - CARD_MARGIN * 2,
          },
        ]}
        onLayout={({ nativeEvent }) => {
          tall.set(nativeEvent.layout.height);
        }}
      >
        <View style={styles.head}>
          <View style={styles.title}>
            <Words size="title" lines={1}>
              {title}
            </Words>
          </View>
          <AGlassCircle of={X} label={t("common.close")} onPress={onClose} />
        </View>

        <SITS_ON_RAISED.Provider value>
          {children}

          {footer}
        </SITS_ON_RAISED.Provider>
      </Animated.View>
    </Modal>
  );
};

AFloatingCard.displayName = "AFloatingCard";

export { AFloatingCard };
