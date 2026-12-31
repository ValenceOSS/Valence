import { StyleSheet, Text, View } from "react-native";
import { serverAvatarOf } from "@ValenceClient/linking/serverAvatarOf";
import { serverPictureUrl } from "@ValenceClient/linking/serverPictureUrl";
import { Face } from "@ValenceTv/components/Face/Face";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ServerHeadingProps } from "@ValenceTv/components/ServerHeading/ServerHeading.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const FACE = 40;

/**
 * A heading over what comes from one server, this one or one linked to it: the picture its admin
 * gave it, or its initial in its colour, and its name, as the phone heads them.
 *
 * @param serverId - The server, or nothing for this one.
 * @param name - Its name.
 * @param colour - Its colour.
 * @param pictureAt - When its picture was last changed, or nothing where it has none.
 */
const ServerHeading = ({ serverId, name, colour, pictureAt }: ServerHeadingProps) => {
  const picture = serverPictureUrl(serverId, pictureAt);

  return (
    <View style={styles.heading} accessibilityRole="header">
      <Face
        profile={{
          id: serverId ?? "identity",
          updatedAt: pictureAt ?? "",
          avatar: serverAvatarOf(picture !== null),
          name,
          colour,
          ...(picture === null ? {} : { pictureUrl: picture }),
        }}
        size={FACE}
      />
      <Text numberOfLines={1} style={styles.name}>
        {name}
      </Text>
    </View>
  );
};

ServerHeading.displayName = "ServerHeading";

const styles = StyleSheet.create({
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.sm,
    paddingHorizontal: tokens.space.md,
    paddingTop: tokens.space.md,
    paddingBottom: tokens.space.xs,
  },
  name: {
    flex: 1,
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    fontWeight: "600",
  },
});

export { ServerHeading };
