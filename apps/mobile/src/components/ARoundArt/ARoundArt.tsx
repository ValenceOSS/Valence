import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { ROUND_ART_WIDTH } from "@ValenceMobile/components/ARoundArt/ROUND_ART_WIDTH";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { ARoundArtProps } from "@ValenceMobile/components/ARoundArt/ARoundArt.types";

const styles = StyleSheet.create({
  fills: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  logo: { bottom: "14%", height: "28%", left: "18%", position: "absolute", width: "64%" },
  name: {
    bottom: "16%",
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
    left: "14%",
    position: "absolute",
    right: "14%",
    textAlign: "center",
    textShadowColor: withAlpha("#000000", 0.6),
    textShadowOffset: { height: 1, width: 0 },
    textShadowRadius: 6,
  },
  picture: { height: "100%", width: "100%" },
  standIn: { alignItems: "center", justifyContent: "center", padding: 12 },
  tile: { overflow: "hidden" },
});

/**
 * A programme as a large round picture with its logo across the lower part, the way a child's home
 * leads with the programmes they already know: found by their look before their name can be read.
 * Where there is no logo, or it cannot be read, the name is written in its place.
 *
 * @param title - What it is called, written where there is no logo.
 * @param artwork - Its backdrop, cut to a circle.
 * @param logo - Its logo, drawn over the backdrop.
 * @param wide - How wide, and so how tall, to draw it.
 */
const ARoundArt = ({ title, artwork, logo, wide = ROUND_ART_WIDTH }: ARoundArtProps) => {
  const colours = useTheColours();
  const [isPictureMissing, setIsPictureMissing] = useState(false);
  const [isLogoMissing, setIsLogoMissing] = useState(false);
  const hasPicture = artwork !== null && !isPictureMissing;

  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: colours.surfaceRaised,
          borderRadius: wide / 2,
          height: wide,
          width: wide,
        },
      ]}
    >
      {hasPicture ? (
        <>
          <ARemotePicture
            style={styles.picture}
            uri={artwork}
            onMissing={() => {
              setIsPictureMissing(true);
            }}
          />
          <View
            style={[styles.fills, { backgroundColor: withAlpha("#000000", 0.22) }]}
            pointerEvents="none"
          />
        </>
      ) : null}

      {hasPicture && logo !== null && !isLogoMissing ? (
        <ARemotePicture
          style={styles.logo}
          uri={logo}
          fit="contain"
          onMissing={() => {
            setIsLogoMissing(true);
          }}
        />
      ) : hasPicture ? (
        <Text style={styles.name} numberOfLines={2}>
          {title}
        </Text>
      ) : (
        <View style={[styles.fills, styles.standIn]}>
          <Words size="small" tone="muted" lines={2}>
            {title}
          </Words>
        </View>
      )}
    </View>
  );
};

ARoundArt.displayName = "ARoundArt";

export { ARoundArt };
