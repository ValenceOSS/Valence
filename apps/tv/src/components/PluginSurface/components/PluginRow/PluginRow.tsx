import { StyleSheet, Text, View } from "react-native";
import { pluginImageUrl } from "@ValenceClient/plugins/pluginImageUrl";
import { Artwork } from "@ValenceTv/components/Artwork/Artwork";
import { Button } from "@ValenceTv/components/Button/Button";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import * as Keyline from "@keyline-icons/react-native/fill";
import { glyphFor } from "@ValenceSDK/surface/glyphFor";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { PluginRowProps } from "@ValenceTv/components/PluginSurface/components/PluginRow/PluginRow.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const PICTURE = 72;

const styles = StyleSheet.create({
  badge: {
    borderRadius: tokens.radii.round,
    paddingHorizontal: tokens.space.sm,
    paddingVertical: 4,
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  acted: { alignItems: "center", flexDirection: "row", gap: tokens.space.sm },
  actedRow: { flex: 1 },
  focused: { backgroundColor: tokens.colours.text, borderRadius: tokens.radii.lg },
  label: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  picture: { borderRadius: tokens.radii.sm, height: PICTURE, width: PICTURE },
  row: {
    alignItems: "center",
    borderRadius: tokens.radii.lg,
    flexDirection: "row",
    gap: tokens.space.sm,
    paddingHorizontal: tokens.space.sm,
    paddingVertical: tokens.space.xs,
  },
  words: { flex: 1, gap: 4 },
});

/**
 * One row of a plugin page on the television: a picture or an icon, a line and a quieter one
 * beneath, a badge at the end, and, where the row does something, a row the remote can land on, or,
 * where the plugin named what it does, a still row with a button saying so at its end.
 *
 * @param row - The row the plugin sent.
 * @param pluginId - The plugin, whose pictures it may show.
 * @param onAct - Told the row was pressed.
 * @param isActing - Whether a press is still being carried out.
 */
const PluginRow = ({ row, pluginId, onAct, isActing = false }: PluginRowProps) => {
  const draw = (isFocused: boolean) => {
    const ink = isFocused ? tokens.colours.onWhite : tokens.colours.text;

    return (
      <View style={[styles.row, isFocused && styles.focused]}>
        {row.image === undefined ? (
          row.icon === undefined ? null : (
            <Icon of={glyphFor(Keyline, row.icon)} size={32} colour={ink} />
          )
        ) : (
          <Artwork path={pluginImageUrl(pluginId, row.image)} style={styles.picture} />
        )}

        <View style={styles.words}>
          <Text numberOfLines={1} style={[styles.label, { color: ink }]}>
            {row.label}
          </Text>
          {row.detail === undefined ? null : (
            <Text
              numberOfLines={2}
              style={[styles.detail, { color: isFocused ? ink : tokens.colours.muted }]}
            >
              {row.detail}
            </Text>
          )}
        </View>

        {row.badge === undefined ? null : (
          <View style={[styles.badge, { backgroundColor: tokens.colours.hover }]}>
            <Text style={[styles.detail, { color: ink }]}>{row.badge}</Text>
          </View>
        )}
      </View>
    );
  };
  const action = row.action;

  if (action !== undefined && row.actionLabel !== undefined) {
    return (
      <View style={styles.acted}>
        <View style={styles.actedRow}>{draw(false)}</View>
        <Button
          label={row.actionLabel}
          spokenLabel={`${row.actionLabel}, ${row.label}`}
          variant="secondary"
          isLoading={isActing}
          onPress={() => {
            onAct(action);
          }}
        />
      </View>
    );
  }

  return action === undefined ? (
    draw(false)
  ) : (
    <Focusable
      label={row.label}
      onPress={() => {
        onAct(action);
      }}
    >
      {(isFocused) => draw(isFocused)}
    </Focusable>
  );
};

PluginRow.displayName = "PluginRow";

export { PluginRow };
