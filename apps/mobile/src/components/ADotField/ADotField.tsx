import { StyleSheet, View } from "react-native";
import { AFadedEdge } from "@ValenceMobile/components/AFadedEdge/AFadedEdge";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ADotFieldProps } from "@ValenceMobile/components/ADotField/ADotField.types";

const styles = StyleSheet.create({
  dots: {
    experimental_backgroundRepeat: "repeat",
    experimental_backgroundSize: "6px 6px",
  },
  holder: { left: 0, position: "absolute", right: 0, top: 0 },
});

/**
 * A field of fine dots across the top of whatever holds it, fading out as it goes down, laid over
 * the light behind a profile and behind the way in, as the web lays its own. It is drawn afresh
 * when the theme changes, as a drawn background left in place keeps its old pattern too.
 *
 * @param high - How far down it reaches.
 * @param fadesOver - How much of that, at its foot, it fades out over.
 */
const ADotField = ({ high, fadesOver }: ADotFieldProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const dot = isDark ? "rgba(255, 255, 255, 0.22)" : "rgba(0, 0, 0, 0.12)";

  return (
    <View key={isDark ? "dark" : "light"} pointerEvents="none" style={styles.holder}>
      <AFadedEdge leading={0} trailing={fadesOver} isUpright>
        <View
          style={[
            styles.dots,
            {
              height: high,
              experimental_backgroundImage: `radial-gradient(circle, ${dot} 0.8px, transparent 1.3px)`,
            },
          ]}
        />
      </AFadedEdge>
    </View>
  );
};

ADotField.displayName = "ADotField";

export { ADotField };
