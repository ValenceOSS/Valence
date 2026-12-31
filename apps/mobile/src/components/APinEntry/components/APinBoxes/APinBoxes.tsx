import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { PIN_DIGITS } from "@ValenceContracts/constants/PIN_DIGITS";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import { APinBox } from "@ValenceMobile/components/APinEntry/components/APinBoxes/components/APinBox/APinBox";
import type { APinBoxesProps } from "@ValenceMobile/components/APinEntry/components/APinBoxes/APinBoxes.types";

const SHAKES_BY = [-12, 10, -8, 6, -3, 0] as const;

const SHAKES_FOR = { duration: 45 };

const styles = StyleSheet.create({
  narrow: { gap: 8 },
  row: { flexDirection: "row", gap: 14, justifyContent: "center" },
});

/**
 * The row of boxes a PIN is shown in, a box a digit. A wrong PIN shakes the row from side to side,
 * as a phone's lock screen does, except for somebody who has asked for less motion. Read by a
 * screen reader through the pad rather than here.
 *
 * @param typed - How many digits are typed.
 * @param isWrong - Whether the PIN was wrong.
 * @param isAccepted - Whether the PIN was right.
 * @param wrongs - How many times a PIN was wrong, each one shaking the row.
 * @param digits - How many boxes there are: a PIN's four, or the six of a code, drawn narrower.
 * @param shown - The digits typed, to show in the boxes, for a code that is not kept secret.
 */
const APinBoxes = ({
  typed,
  isWrong,
  isAccepted,
  wrongs,
  digits = PIN_DIGITS,
  shown,
}: APinBoxesProps) => {
  const isNarrow = digits > PIN_DIGITS;
  const isStill = usePrefersStillness();
  const shake = useSharedValue(0);

  useEffect(() => {
    if (wrongs === 0 || isStill) {
      return;
    }

    shake.set(withSequence(...SHAKES_BY.map((by) => withTiming(by, SHAKES_FOR))));
  }, [wrongs, isStill, shake]);

  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  return (
    <Animated.View
      style={[styles.row, isNarrow && styles.narrow, shaking]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: digits }, (_, at) => (
        <APinBox
          key={at}
          at={at}
          isFilled={at < typed}
          isLit={at === Math.min(typed, digits - 1) && !isAccepted}
          isWrong={isWrong}
          isAccepted={isAccepted}
          isStill={isStill}
          isNarrow={isNarrow}
          {...(shown === undefined ? {} : { digit: shown[at] ?? "" })}
        />
      ))}
    </Animated.View>
  );
};

APinBoxes.displayName = "APinBoxes";

export { APinBoxes };
