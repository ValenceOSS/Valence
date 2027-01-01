import { useContext } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ABlur } from "@ValenceMobile/components/ABlur/ABlur";
import { IS_A_CARD } from "@ValenceMobile/components/APageStack/IS_A_CARD";
import { Words } from "@ValenceMobile/components/Words/Words";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import { CLOCK_LINE } from "@ValenceMobile/platform/CLOCK_LINE";
import type { TheTopBarProps } from "@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar.types";

const BAR = 52;

const ON_A_CARD = 68;

const FADES_OVER = 40;

const CLEAR_OF_THE_ARROW = 64;

const BESIDE_THE_CLOCK_BY = 12;

const styles = StyleSheet.create({
  bar: { left: 0, overflow: "hidden", position: "absolute", right: 0, top: 0 },
  edge: { bottom: 0, height: StyleSheet.hairlineWidth, left: 0, position: "absolute", right: 0 },
  title: {
    alignItems: "center",
    bottom: 0,
    height: BAR,
    justifyContent: "center",
    left: CLEAR_OF_THE_ARROW,
    position: "absolute",
    right: CLEAR_OF_THE_ARROW,
  },
});

/**
 * The bar a page with artwork at its head grows once that artwork has scrolled away, as the web's
 * dialogs grow a title: the page blurred behind the clock and the way back, so nothing scrolls
 * under them, with what the page is about named in the middle. On a card it is as tall as the cross
 * and the button across from it with room above and below, since there is no clock above it there.
 * On a folding phone whose clock sits at the right of the top row, the way back goes up into that
 * row, so the bar is only that row and names the page between the two.
 *
 * @param over - The page beneath it.
 * @param title - What the page is about, where it says.
 * @param scrolled - How far the page has scrolled.
 * @param from - How far it has to scroll before the bar comes in.
 * @param isPast - Whether it has scrolled that far.
 * @param clockTakes - How far in from the right the clock reaches, with the way back beside it.
 */
const TheTopBar = ({ over, title, scrolled, from, isPast, clockTakes = null }: TheTopBarProps) => {
  const room = useSafeAreaInsets();
  const colours = useTheColours();
  const isACard = useContext(IS_A_CARD);
  const isBesideTheClock = clockTakes !== null && !isACard;
  const tall = isBesideTheClock
    ? Math.max(room.top, CLOCK_LINE + BAR / 2)
    : (isACard ? ON_A_CARD : BAR) * DRAWN_LARGER + (isACard ? 0 : room.top);
  const shown = scrolled.interpolate({
    inputRange: [from, from + FADES_OVER],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  return (
    <View style={[styles.bar, { height: tall }]} pointerEvents="none">
      <ABlur
        over={over}
        isDark={colours.surface === theColours.dark.surface}
        isOn={isPast}
        changesOver={250}
      />

      <Animated.View style={[styles.edge, { backgroundColor: colours.border, opacity: shown }]} />

      {title === undefined || !isPast ? null : (
        <Animated.View
          style={[
            styles.title,
            isACard && { height: ON_A_CARD * DRAWN_LARGER },
            clockTakes !== null &&
              isBesideTheClock && {
                bottom: undefined,
                right: clockTakes + BESIDE_THE_CLOCK_BY,
                top: CLOCK_LINE - BAR / 2,
              },
            { opacity: shown },
          ]}
        >
          <Words lines={1} isStrong>
            {title}
          </Words>
        </Animated.View>
      )}
    </View>
  );
};

TheTopBar.displayName = "TheTopBar";

export { TheTopBar };
