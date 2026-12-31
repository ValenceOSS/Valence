import { StyleSheet, Text, View } from "react-native";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { ACornerWordProps } from "@ValenceMobile/components/ACornerWord/ACornerWord.types";

const styles = StyleSheet.create({
  pill: {
    alignItems: "center",
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    left: 8,
    minWidth: 24,
    paddingHorizontal: 7,
    position: "absolute",
    top: 8,
  },
  word: {
    color: "#ffffff",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
  },
});

/**
 * A short word over the top left corner of a cover, white on a dark pill so it reads over any
 * picture, such as a book's place in its series.
 *
 * @param word - What it says.
 * @param label - What it means in full, said out loud in its place, where the word alone would not
 *   say.
 */
const ACornerWord = ({ word, label }: ACornerWordProps) => (
  <View
    style={[styles.pill, { backgroundColor: withAlpha("#000000", 0.6) }]}
    accessible
    accessibilityRole="image"
    accessibilityLabel={label ?? word}
  >
    <Text style={styles.word}>{word}</Text>
  </View>
);

ACornerWord.displayName = "ACornerWord";

export { ACornerWord };
