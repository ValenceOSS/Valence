import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { theColours } from "@ValenceMobile/theme/theColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { FONTS } from "@ValenceNative/theme/FONTS";
import type { APinBoxProps } from "@ValenceMobile/components/APinEntry/components/APinBoxes/components/APinBox/APinBox.types";

const EASES = Easing.bezier(0.23, 1, 0.32, 1);

const FILLS = { duration: 150, easing: EASES };

const LIGHTS = { duration: 140, easing: EASES };

const TURNS = { duration: 240, easing: EASES };

const SWELLS = { duration: 120, easing: EASES };

const SETTLES = { duration: 200, easing: EASES };

const SWELLS_TO = 1.35;

const WAVES_BY = 45;

const DOT = 12;

const EDGE_IN_THE_DARK = 0.4;

const EDGE_IN_THE_LIGHT = 0.55;

const SIDE = 56;

const HIGH = 64;

const NARROW_SIDE = 44;

const NARROW_HIGH = 56;

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1.5,
    height: HIGH,
    justifyContent: "center",
    width: SIDE,
  },
  digit: { fontFamily: FONTS.sans.medium, fontSize: 26 },
  dot: { borderRadius: DOT / 2, height: DOT, width: DOT },
  narrow: { borderRadius: 12, height: NARROW_HIGH, width: NARROW_SIDE },
});

/**
 * One box of a PIN's row, holding a dot once its digit is typed. The dot grows and fades in from
 * the box's middle and back out when the digit is taken away; the box the next digit goes in is
 * edged in the page's ink, and every edge eases to red while the PIN was wrong. Once the PIN is
 * right the dots swell and settle one after another. Each change starts from wherever the last one
 * had got to, so fast typing never restarts one, and somebody who has asked for less motion sees
 * the dots fade without growing.
 *
 * @param at - Which box it is.
 * @param isFilled - Whether its digit is typed.
 * @param isLit - Whether the next digit goes in it.
 * @param isWrong - Whether the PIN was wrong.
 * @param isAccepted - Whether the PIN was right.
 * @param isStill - Whether somebody has asked for less motion.
 * @param digit - The digit to show in place of a dot, for a code that is not kept secret.
 * @param isNarrow - Whether it is drawn narrower, for a row of more boxes than a PIN has.
 */
const APinBox = ({
  at,
  isFilled,
  isLit,
  isWrong,
  isAccepted,
  isStill,
  digit,
  isNarrow = false,
}: APinBoxProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const edge = withAlpha(colours.text, isDark ? EDGE_IN_THE_DARK : EDGE_IN_THE_LIGHT);
  const ink = colours.text;
  const red = colours.danger;
  const filled = useSharedValue(isFilled ? 1 : 0);
  const lit = useSharedValue(isLit ? 1 : 0);
  const wrong = useSharedValue(isWrong ? 1 : 0);
  const swell = useSharedValue(1);

  useEffect(() => {
    filled.set(withTiming(isFilled ? 1 : 0, FILLS));
  }, [isFilled, filled]);

  useEffect(() => {
    lit.set(withTiming(isLit ? 1 : 0, LIGHTS));
  }, [isLit, lit]);

  useEffect(() => {
    wrong.set(withTiming(isWrong ? 1 : 0, TURNS));
  }, [isWrong, wrong]);

  useEffect(() => {
    if (!isAccepted || isStill) {
      return;
    }

    swell.set(
      withDelay(at * WAVES_BY, withSequence(withTiming(SWELLS_TO, SWELLS), withTiming(1, SETTLES))),
    );
  }, [isAccepted, isStill, at, swell]);

  const box = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      wrong.get(),
      [0, 1],
      [interpolateColor(lit.get(), [0, 1], [edge, ink]), red],
    ),
  }));

  const dot = useAnimatedStyle(() => ({
    opacity: filled.get(),
    transform: [{ scale: (isStill ? 1 : 0.4 + 0.6 * filled.get()) * swell.get() }],
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        isNarrow && styles.narrow,
        { backgroundColor: colours.surfaceRaised },
        box,
      ]}
    >
      {digit === undefined ? (
        <Animated.View style={[styles.dot, { backgroundColor: ink }, dot]} />
      ) : (
        <Animated.Text style={[styles.digit, { color: ink }, dot]}>{digit}</Animated.Text>
      )}
    </Animated.View>
  );
};

APinBox.displayName = "APinBox";

export { APinBox };
