import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PictureWash } from "@ValenceTv/components/PictureWash/PictureWash";
import { tokens } from "@ValenceTv/theme/tokens";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { MoodBackdropProps } from "@ValenceTv/components/MoodBackdrop/MoodBackdrop.types";

const BLUR = 90;

/**
 * The light behind every page: whatever is showing, blurred past recognition and dimmed, so the whole
 * screen takes on its colours — the television's answer to the web's mood lighting, which reads the
 * colours off the picture and lights the page with them.
 *
 * Changing what is shown crossfades the light rather than cutting it. It is drawn again only when
 * the picture changes, since blurring it is the costliest thing on the screen.
 *
 * @param path - The picture whose colours light the page, or nothing for the plain surface.
 */
const MoodLight = ({ path }: MoodBackdropProps) => (
  <View style={[StyleSheet.absoluteFill, styles.surface]} pointerEvents="none">
    {path === null ? null : <PictureWash path={path} blur={BLUR} style={styles.light} />}

    <LinearGradient
      colors={[withAlpha(tokens.colours.canvas, 0.35), tokens.colours.canvas]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 0.95 }}
      style={StyleSheet.absoluteFill}
    />
  </View>
);

const MoodBackdrop = memo(MoodLight);

MoodBackdrop.displayName = "MoodBackdrop";

const styles = StyleSheet.create({
  surface: { backgroundColor: tokens.colours.canvas },
  light: { opacity: 0.6 },
});

export { MoodBackdrop };
