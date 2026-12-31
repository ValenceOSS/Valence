import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  withDelay,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import * as Haptics from "expo-haptics";
import { Bin } from "@keyline-icons/react-native";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ASwipeToRemoveProps } from "@ValenceMobile/components/ASwipeToRemove/ASwipeToRemove.types";

const STARTS_AFTER = 12;

const REMOVES_PAST = 0.35;

const GOES_IN_MS = 180;

const STRETCH = 0.55;

const COMES_BACK_AFTER_MS = 1500;

const WHITE = "#ffffff";

const styles = StyleSheet.create({
  behind: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    overflow: "hidden",
    position: "absolute",
    right: 0,
    top: 0,
  },
  whole: { overflow: "hidden" },
});

/**
 * A row in a list that is taken away by swiping it to the start, as a list on an iPhone is: the
 * row follows the finger, uncovering a red bin where it was, as far as a third of the way, where a
 * tap says it will now be removed, and past that it holds back more the further it is pulled. Let
 * go past that point, it slides off and is removed; short of it, it springs back, as it does if it
 * is still there a moment after, its removal turned down. Anybody using a screen reader is offered
 * the same as one of the row's actions.
 *
 * @param children - The row.
 * @param label - What removing it is called, naming what goes.
 * @param onRemove - Told to remove it.
 */
const ASwipeToRemove = ({ children, label, onRemove }: ASwipeToRemoveProps) => {
  const colours = useTheColours();
  const wide = useSharedValue(0);
  const moved = useSharedValue(0);
  const isPast = useSharedValue(false);

  const tap = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const remove = () => {
    onRemove();
    moved.set(withDelay(COMES_BACK_AFTER_MS, withSpring(0)));
  };

  const swipe = usePanGesture({
    activeOffsetX: [-STARTS_AFTER, STARTS_AFTER],
    failOffsetY: [-STARTS_AFTER, STARTS_AFTER],
    onUpdate: (event) => {
      "worklet";

      const pulled = Math.max(0, -event.translationX);
      const point = wide.get() * REMOVES_PAST;
      const beyond = Math.max(1, wide.get() - point);
      const over = pulled - point;
      const shown = over <= 0 ? pulled : point + (1 - 1 / ((over * STRETCH) / beyond + 1)) * beyond;
      const isPastNow = point > 0 && over > 0;

      if (isPastNow !== isPast.get()) {
        isPast.set(isPastNow);
        scheduleOnRN(tap);
      }

      moved.set(-shown);
    },
    onDeactivate: () => {
      "worklet";

      const across = wide.get();
      const isGoing = isPast.get();

      isPast.set(false);

      if (across > 0 && isGoing) {
        moved.set(withTiming(-across, { duration: GOES_IN_MS }));
        scheduleOnRN(remove);

        return;
      }

      moved.set(withSpring(0));
    },
  });

  const row = useAnimatedStyle(() => ({ transform: [{ translateX: moved.get() }] }));
  const uncovered = useAnimatedStyle(() => ({ width: -moved.get() }));

  return (
    <View
      style={styles.whole}
      onLayout={(event) => {
        wide.set(event.nativeEvent.layout.width);
      }}
      accessibilityActions={[{ name: "remove", label }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "remove") {
          onRemove();
        }
      }}
    >
      <Animated.View style={[styles.behind, { backgroundColor: colours.danger }, uncovered]}>
        <Icon of={Bin} size={20} colour={WHITE} label={label} />
      </Animated.View>
      <GestureDetector gesture={swipe}>
        <Animated.View style={row}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
};

ASwipeToRemove.displayName = "ASwipeToRemove";

export { ASwipeToRemove };
