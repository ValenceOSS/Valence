import { StyleSheet, View } from "react-native";
import type { DotFieldProps } from "@ValenceTv/components/DotField/DotField.types";

const PITCH = 6;

const DOTS = "radial-gradient(circle, rgba(255, 255, 255, 0.22) 0.8px, transparent 1.3px)";

/**
 * A field of fine dots across the top of the screen, fading out as it goes down, as the phone and
 * the web lay theirs over the lights of the way in: dots six points apart, so the same size beside
 * the screen on every television, sharper on a 4K one.
 *
 * A television has nothing to fade a pattern through, so the part that fades is drawn a row of dots
 * at a time, each a little fainter than the one above, which reads as one smooth fade since every
 * row holds exactly one line of dots.
 *
 * @param high - How far down it reaches.
 * @param fadesOver - How much of that, at its foot, it fades out over.
 */
const DotField = ({ high, fadesOver }: DotFieldProps) => {
  const fading = Math.max(1, Math.round(fadesOver / PITCH));
  const solid = Math.max(0, Math.round((high - fadesOver) / PITCH) * PITCH);

  return (
    <View pointerEvents="none" style={styles.holder} shouldRasterizeIOS>
      <View style={[styles.dots, { height: solid }]} />
      {Array.from({ length: fading }, (_, row) => (
        <View
          key={row.toString()}
          style={[styles.dots, { height: PITCH, opacity: 1 - (row + 1) / (fading + 1) }]}
        />
      ))}
    </View>
  );
};

DotField.displayName = "DotField";

const styles = StyleSheet.create({
  holder: { position: "absolute", top: 0, left: 0, right: 0 },
  dots: {
    experimental_backgroundImage: DOTS,
    experimental_backgroundRepeat: "repeat",
    experimental_backgroundSize: "6px 6px",
  },
});

export { DotField };
