import { Children, isValidElement } from "react";
import { StyleSheet, Text, View } from "react-native";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { tokens } from "@ValenceTv/theme/tokens";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { SettingGroupProps } from "@ValenceTv/components/SettingGroup/SettingGroup.types";

const HAIRLINE = 2;
const CORNER = 32;

/**
 * Settings that belong together, as the phone draws them over a profile's own colour: the group's
 * name in small capitals above, and its rows on one see-through rounded card with a hairline
 * between each.
 *
 * @param title - What the group is, said above it.
 * @param children - Its rows.
 */
const SettingGroup = ({ title, children }: SettingGroupProps) => {
  const rows = Children.toArray(children);

  return (
    <View style={styles.group}>
      {title === undefined ? null : <Text style={styles.title}>{title}</Text>}

      <View style={styles.card}>
        <View pointerEvents="none" style={styles.outline} />
        {rows.map((row, at) => (
          <View key={isValidElement(row) && row.key !== null ? row.key : at.toString()}>
            {at === 0 ? null : <View style={styles.line} />}
            {row}
          </View>
        ))}
      </View>
    </View>
  );
};

SettingGroup.displayName = "SettingGroup";

const styles = StyleSheet.create({
  group: { alignSelf: "stretch", gap: tokens.space.xs },
  title: {
    ...OVER_THE_LIGHTS,
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small - 4,
    lineHeight: lineFor(tokens.type.small - 4),
    fontWeight: "600",
    letterSpacing: 1.6,
    paddingHorizontal: tokens.space.md,
    textTransform: "uppercase",
  },
  card: {
    borderRadius: CORNER,
    backgroundColor: "rgba(255,255,255,0.07)",
    overflow: "hidden",
  },
  outline: {
    ...StyleSheet.absoluteFill,
    borderRadius: CORNER,
    borderWidth: HAIRLINE,
    borderColor: "rgba(255,255,255,0.1)",
  },
  line: {
    height: HAIRLINE,
    marginLeft: tokens.space.md,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
});

export { SettingGroup };
