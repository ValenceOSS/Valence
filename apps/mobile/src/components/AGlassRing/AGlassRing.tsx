import { StyleSheet, View } from "react-native";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { RING_WIDTH } from "@ValenceMobile/components/AGlassRing/RING_WIDTH";
import { glassOf } from "@ValenceNative/pictures/glassOf";
import type { AGlassRingProps } from "@ValenceMobile/components/AGlassRing/AGlassRing.types";

const styles = StyleSheet.create({
  disc: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  ring: { borderWidth: StyleSheet.hairlineWidth },
});

/**
 * A face in a ring of glass: a round disc holding it, inside a translucent band with a fine bright
 * edge, as a profile's face is shown large.
 *
 * @param side - How wide the disc is, the ring adding a little either side.
 * @param band - How wide the band of glass is.
 * @param discRef - Given the disc, to measure where the face is on the screen.
 * @param children - The face.
 */
const AGlassRing = ({ side, band = RING_WIDTH, discRef, children }: AGlassRingProps) => {
  const colours = useTheColours();
  const glass = glassOf(colours.surface === theColours.dark.surface);

  return (
    <View
      style={[
        styles.ring,
        {
          backgroundColor: glass.band,
          borderColor: glass.edge,
          borderRadius: side / 2 + band,
          padding: band,
        },
      ]}
    >
      <View
        {...(discRef === undefined ? {} : { ref: discRef })}
        collapsable={false}
        style={[
          styles.disc,
          {
            backgroundColor: withAlpha(colours.text, 0.08),
            borderRadius: side / 2,
            height: side,
            width: side,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
};

AGlassRing.displayName = "AGlassRing";

export { AGlassRing };
