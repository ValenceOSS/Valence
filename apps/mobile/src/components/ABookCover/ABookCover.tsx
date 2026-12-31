import { BookOpen } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ABookCoverProps } from "@ValenceMobile/components/ABookCover/ABookCover.types";

const styles = StyleSheet.create({
  bookShaped: { aspectRatio: 2 / 3 },
  cover: {
    alignItems: "center",
    borderRadius: 10,
    justifyContent: "center",
    overflow: "hidden",
  },
  fills: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  lifted: {
    borderRadius: 10,
    elevation: 12,
    shadowColor: "#000000",
    shadowOffset: { height: 14, width: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 22,
  },
  square: { aspectRatio: 1 },
});

/**
 * A book's cover, lifted off what is behind it by a shadow, with an open book drawn in its place
 * where it has none: upright as a book's, or square as an audiobook's usually is.
 *
 * @param title - The book's title, for somebody who cannot see the cover.
 * @param cover - Where its cover is, or nothing where it has none.
 * @param wide - How wide to draw it.
 * @param isSquare - Whether to draw it square rather than a book's shape.
 */
const ABookCover = ({ title, cover, wide, isSquare }: ABookCoverProps) => {
  const colours = useTheColours();

  return (
    <View
      style={[styles.lifted, { backgroundColor: colours.surfaceRaised }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={title}
    >
      <View
        style={[
          styles.cover,
          isSquare ? styles.square : styles.bookShaped,
          { backgroundColor: colours.surfaceRaised, width: wide },
        ]}
      >
        {cover === null ? (
          <Icon of={BookOpen} size={44} colour={colours.textMuted} />
        ) : (
          <ARemotePicture style={styles.fills} uri={cover} />
        )}
      </View>
    </View>
  );
};

ABookCover.displayName = "ABookCover";

export { ABookCover };
