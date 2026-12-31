import { StyleSheet, Text, View } from "react-native";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { ACCOUNT_LAYOUT } from "@ValenceTv/screens/Account/ACCOUNT_LAYOUT";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { ActionPreviewProps } from "@ValenceTv/screens/Account/components/ActionPreview/ActionPreview.types";

const PICTURE = 240;
const ICON = 112;

/**
 * What stands beside the account's list while the remote is on a row that acts rather than opens
 * a page, as the television's own Settings does: the row's icon drawn large on a card, and its name
 * beneath, in red for one that cannot be undone.
 *
 * @param icon - The row's icon.
 * @param label - The row's name.
 * @param isDanger - Whether the row signs out or does something else that cannot be undone.
 */
const ActionPreview = ({ icon, label, isDanger = false }: ActionPreviewProps) => {
  const colour = isDanger ? tokens.colours.danger : tokens.colours.text;

  return (
    <View pointerEvents="none" style={styles.preview}>
      <View style={styles.picture}>
        <Icon of={icon} size={ICON} colour={colour} />
      </View>
      <Text style={[styles.name, { color: colour }]}>{label}</Text>
    </View>
  );
};

ActionPreview.displayName = "ActionPreview";

const styles = StyleSheet.create({
  preview: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: ACCOUNT_LAYOUT.paneLeft,
    right: tokens.space.edge,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.space.md,
  },
  picture: {
    width: PICTURE,
    height: PICTURE,
    borderRadius: PICTURE / 2,
    borderWidth: 2,
    borderColor: tokens.colours.line,
    backgroundColor: tokens.colours.hover,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.heading,
    lineHeight: lineFor(tokens.type.heading),
    fontWeight: "700",
  },
});

export { ActionPreview };
