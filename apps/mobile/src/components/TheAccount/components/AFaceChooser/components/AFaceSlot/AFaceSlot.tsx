import { StyleSheet, View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from "react-native-reanimated";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { AFaceSlotProps } from "@ValenceMobile/components/TheAccount/components/AFaceChooser/components/AFaceSlot/AFaceSlot.types";

const AWAY_SCALE = 0.42;

const FAR_SCALE = 0.34;

const AWAY_FADE = 0.75;

const styles = StyleSheet.create({
  slot: { alignItems: "center", justifyContent: "center" },
});

/**
 * One face along the chooser's row, drawn in a disc at full size where it sits in the middle and
 * shrinking and fading the further the row is scrolled away from it, so the one in the middle is
 * plainly the one chosen and its neighbours wait small at either side.
 *
 * @param at - Where it stands along the row.
 * @param scrolled - How far the row is scrolled, in slots.
 * @param wide - How wide a slot is.
 * @param side - How large the face is in the middle.
 * @param profile - The profile, wearing the face to draw.
 * @param isHidden - Whether it is left out, while the same face flies in to take its place.
 */
const AFaceSlot = ({ at, scrolled, wide, side, profile, isHidden }: AFaceSlotProps) => {
  const colours = useTheColours();

  const placed = useAnimatedStyle(() => {
    const away = Math.abs(scrolled.get() - at);

    return {
      opacity: interpolate(away, [0, 1, 2], [1, AWAY_FADE, 0], Extrapolation.CLAMP),
      transform: [
        { scale: interpolate(away, [0, 1, 2], [1, AWAY_SCALE, FAR_SCALE], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <View style={[styles.slot, { width: wide, height: side }]}>
      <Animated.View
        style={[
          placed,
          {
            backgroundColor: withAlpha(colours.text, 0.08),
            borderRadius: side / 2,
            height: side,
            opacity: isHidden ? 0 : 1,
            overflow: "hidden",
            width: side,
          },
        ]}
      >
        <AFace profile={profile} side={side} isBare />
      </Animated.View>
    </View>
  );
};

AFaceSlot.displayName = "AFaceSlot";

export { AFaceSlot };
