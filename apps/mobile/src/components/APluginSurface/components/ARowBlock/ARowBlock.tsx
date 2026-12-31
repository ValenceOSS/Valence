import { StyleSheet, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { ChevronRight } from "@keyline-icons/react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import * as Keyline from "@keyline-icons/react-native/fill";
import { glyphFor } from "@ValenceSDK/surface/glyphFor";
import { pluginImageUrl } from "@ValenceClient/plugins/pluginImageUrl";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { ARowBlockProps } from "@ValenceMobile/components/APluginSurface/components/ARowBlock/ARowBlock.types";

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  picture: { borderRadius: 8, height: 44, width: 44 },
  carded: { minHeight: 52, paddingHorizontal: 16, paddingVertical: 10 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 48, paddingVertical: 6 },
  words: { flex: 1, gap: 2 },
});

/**
 * One row of a plugin page: a picture or an icon, a line and a quieter line beneath it, a badge at
 * the end, and, where the row does something, the whole row to press, or, where the plugin named
 * what it does, a small button saying so at its end.
 *
 * @param row - The row the plugin sent.
 * @param pluginId - The plugin, whose pictures it may show.
 * @param onAct - Told the row was pressed.
 * @param isActing - Whether a press is still being carried out.
 * @param isCarded - Whether it sits in a card, inset from its edge and pressed as a whole, what it
 *   does said at its end rather than on a button of its own.
 */
const ARowBlock = ({ row, pluginId, onAct, isActing, isCarded = false }: ARowBlockProps) => {
  const colours = useTheColours();
  const action = row.action;
  const inner = (
    <View style={[styles.row, isCarded && styles.carded]}>
      {row.image === undefined ? (
        row.icon === undefined ? null : (
          <Icon of={glyphFor(Keyline, row.icon)} size={22} colour={colours.text} />
        )
      ) : (
        <ARemotePicture
          uri={onThisServer(pluginImageUrl(pluginId, row.image))}
          style={[styles.picture, { backgroundColor: colours.surfaceRaised }]}
        />
      )}

      <View style={styles.words}>
        <Words lines={2}>{row.label}</Words>
        {row.detail === undefined ? null : (
          <Words size="small" tone="muted" lines={2}>
            {row.detail}
          </Words>
        )}
      </View>

      {row.badge === undefined ? null : (
        <View style={[styles.badge, { backgroundColor: withAlpha(colours.text, 0.1) }]}>
          <Words size="small" tone="muted">
            {row.badge}
          </Words>
        </View>
      )}

      {action === undefined ? null : row.actionLabel === undefined || isCarded ? (
        <>
          {row.actionLabel === undefined ? null : <Words tone="muted">{row.actionLabel}</Words>}
          <Icon of={ChevronRight} size={18} colour={colours.textMuted} />
        </>
      ) : (
        <Button
          tone="quiet"
          label={`${row.actionLabel}, ${row.label}`}
          isDisabled={isActing}
          onPress={() => {
            onAct(action);
          }}
        >
          {row.actionLabel}
        </Button>
      )}
    </View>
  );

  return action === undefined || (row.actionLabel !== undefined && !isCarded) ? (
    inner
  ) : (
    <Button
      tone="bare"
      label={row.actionLabel === undefined ? row.label : `${row.actionLabel}, ${row.label}`}
      isDisabled={isActing}
      onPress={() => {
        onAct(action);
      }}
    >
      {inner}
    </Button>
  );
};

ARowBlock.displayName = "ARowBlock";

export { ARowBlock };
