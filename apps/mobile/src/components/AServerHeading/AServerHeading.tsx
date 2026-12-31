import { StyleSheet, Text, View } from "react-native";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { AServerFace } from "@ValenceMobile/components/AServerFace/AServerFace";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AServerHeadingProps } from "@ValenceMobile/components/AServerHeading/AServerHeading.types";

const FACE = 18;

const styles = StyleSheet.create({
  name: {
    fontFamily: FONTS.sans.medium,
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});

/**
 * The start of one server's libraries in a card that holds several servers': its face and its name
 * in small capitals, as a group's own name is said.
 *
 * @param serverId - The server, or nothing for this one.
 * @param name - What it is called here.
 * @param colour - Its colour.
 * @param pictureAt - When its picture was last changed, or nothing where it has none.
 */
const AServerHeading = ({ serverId, name, colour, pictureAt }: AServerHeadingProps) => {
  const colours = useTheColours();

  return (
    <View style={styles.row} accessibilityRole="header">
      <AServerFace
        serverId={serverId}
        name={name}
        colour={colour}
        pictureAt={pictureAt}
        side={FACE}
      />
      <Text style={[styles.name, { color: colours.textMuted }]}>{name}</Text>
    </View>
  );
};

AServerHeading.displayName = "AServerHeading";

export { AServerHeading };
