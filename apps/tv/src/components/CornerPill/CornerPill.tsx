import { StyleSheet, Text, View } from "react-native";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { CornerPillProps } from "@ValenceTv/components/CornerPill/CornerPill.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

/**
 * A short word or number over a top corner of a card's picture: on the right, dark figures on a
 * white pill, such as how many episodes are left; on the left, white on a dark one, such as a book's
 * place in its series.
 *
 * @param word - What it says.
 * @param label - What it means, said out loud, where the word alone would not say.
 * @param corner - Which top corner it sits in.
 */
const CornerPill = ({ word, label, corner = "right" }: CornerPillProps) => (
  <View
    style={[styles.pill, corner === "left" ? styles.left : styles.right]}
    accessible
    accessibilityLabel={label ?? word}
  >
    <Text style={[styles.word, corner === "left" ? styles.onDark : styles.onLight]}>{word}</Text>
  </View>
);

CornerPill.displayName = "CornerPill";

const styles = StyleSheet.create({
  pill: {
    position: "absolute",
    top: tokens.space.sm,
    minWidth: 36,
    height: 36,
    paddingHorizontal: tokens.space.sm,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  right: { right: tokens.space.sm, backgroundColor: tokens.colours.text },
  left: { left: tokens.space.sm, backgroundColor: tokens.colours.scrim },
  word: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  onLight: { color: tokens.colours.onWhite },
  onDark: { color: tokens.colours.onScrim },
});

export { CornerPill };
