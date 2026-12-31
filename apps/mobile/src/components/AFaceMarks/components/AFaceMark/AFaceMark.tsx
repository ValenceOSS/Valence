import { useContext } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { faceMarkOf } from "@ValenceNative/pictures/faceMarkOf";
import { CARRIED_SCALE } from "@ValenceMobile/carrying/CARRIED_SCALE";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AFaceMarkProps } from "@ValenceMobile/components/AFaceMarks/components/AFaceMark/AFaceMark.types";

const styles = StyleSheet.create({
  chip: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
});

/**
 * One mark over a bottom corner of a face: a small round chip, raised off the face and sized with
 * it. On a face being carried, which is drawn at the size it left and stretched on its way, the
 * chip is drawn at each moment as a face of that moment's size draws it, so it grows and settles
 * with the face and is the size the face it lands on draws when it gets there.
 *
 * @param side - How wide the face is drawn.
 * @param corner - Which bottom corner it sits in.
 * @param of - Its glyph.
 * @param colour - Its glyph's colour.
 * @param label - What it says to a screen reader.
 */
const AFaceMark = ({ side, corner, of, colour, label }: AFaceMarkProps) => {
  const colours = useTheColours();
  const scale = useContext(CARRIED_SCALE);
  const { mark, glyph } = faceMarkOf(side, corner, undefined, true);

  const sized = useAnimatedStyle(() => {
    const stretched = scale === null ? 1 : scale.get();

    if (stretched === 1) {
      return { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    }

    const drawn = faceMarkOf(side, corner, undefined, true).mark;
    const now = faceMarkOf(side * stretched, corner, undefined, true).mark;
    const width = now.width / stretched;
    const shift = now.bottom / stretched + width / 2 - (drawn.bottom + drawn.width / 2);

    return {
      transform: [
        { translateX: corner === "end" ? -shift : shift },
        { translateY: -shift },
        { scale: width / drawn.width },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[mark, styles.chip, { backgroundColor: colours.surfaceRaised }, sized]}
    >
      <Icon of={of} size={glyph} colour={colour} label={label} />
    </Animated.View>
  );
};

AFaceMark.displayName = "AFaceMark";

export { AFaceMark };
