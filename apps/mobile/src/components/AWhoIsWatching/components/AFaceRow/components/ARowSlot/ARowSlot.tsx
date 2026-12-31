import { StyleSheet, View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from "react-native-reanimated";
import type { ARowSlotProps } from "@ValenceMobile/components/AWhoIsWatching/components/AFaceRow/components/ARowSlot/ARowSlot.types";

const AWAY_SCALE = 0.62;

const FAR_SCALE = 0.48;

const AWAY_FADE = 0.55;

const styles = StyleSheet.create({
  slot: { alignItems: "center", justifyContent: "center" },
});

/**
 * One place in a row of faces, holding its face whole in the middle and smaller and fainter the
 * further it is from it, as the row is swiped.
 *
 * @param at - Where it is in the row.
 * @param scrolled - How far along the row is, in faces.
 * @param wide - How much of the row each face has.
 * @param side - How wide a face is in the middle.
 * @param children - The face.
 */
const ARowSlot = ({ at, scrolled, wide, side, children }: ARowSlotProps) => {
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
      <Animated.View style={placed}>{children}</Animated.View>
    </View>
  );
};

ARowSlot.displayName = "ARowSlot";

export { ARowSlot };
