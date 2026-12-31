import { StyleSheet, View } from "react-native";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ATitlePosterProps } from "@ValenceMobile/components/TheAccount/components/TheProfileTitles/components/ATitlePoster/ATitlePoster.types";

const WIDE = 40;

const styles = StyleSheet.create({
  poster: {
    borderCurve: "continuous",
    borderRadius: 6,
    height: WIDE * 1.5,
    overflow: "hidden",
    width: WIDE,
  },
  picture: { height: "100%", width: "100%" },
});

/**
 * A film's or show's poster, small, beside its name in a list, or an empty card of the same shape
 * where it has none.
 *
 * @param mediaId - The film, or an episode standing for its show, or nothing where there is none.
 * @param isOfTitle - Whether the show's own poster is wanted rather than the episode's.
 */
const ATitlePoster = ({ mediaId, isOfTitle }: ATitlePosterProps) => {
  const colours = useTheColours();

  return (
    <View style={[styles.poster, { backgroundColor: colours.surfaceRaised }]}>
      {mediaId === null ? null : (
        <ARemotePicture
          style={styles.picture}
          uri={onThisServer(artworkUrl(mediaId, "poster", { isOfTitle, size: "small" }))}
        />
      )}
    </View>
  );
};

ATitlePoster.displayName = "ATitlePoster";

export { ATitlePoster };
