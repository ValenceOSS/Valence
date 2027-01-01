import { StyleSheet, Text, View } from "react-native";
import { usePluginSurface } from "@ValenceClient/plugins/usePluginSurface";
import { PluginSurface } from "@ValenceTv/components/PluginSurface/PluginSurface";
import { PluginNotice } from "@ValenceTv/components/PluginSurface/components/PluginNotice/PluginNotice";
import { ScanToConnect } from "@ValenceTv/components/ScanToConnect/ScanToConnect";
import { useScanToOpen } from "@ValenceTv/plugins/useScanToOpen";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { PluginPanelProps } from "@ValenceTv/components/PluginPanels/components/PluginPanel/PluginPanel.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const styles = StyleSheet.create({
  from: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  panel: {
    borderColor: tokens.colours.line,
    borderRadius: tokens.radii.xl,
    borderWidth: 2,
    gap: tokens.space.sm,
    padding: tokens.space.md,
    width: tokens.ACTION_WIDTH * 1.5,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
});

/**
 * One plugin's panel about the film, programme or book on the television, boxed and named for the plugin
 * that drew it, so nobody mistakes it for Valence's own. A panel that cannot be read is left out.
 *
 * @param pluginId - The plugin.
 * @param pluginName - What the plugin is called.
 * @param panelId - Which of its panels.
 * @param title - What the panel is called.
 * @param on - Whether it is about a film, a programme or a book.
 * @param subjectId - Which one.
 */
const PluginPanel = ({ pluginId, pluginName, panelId, title, on, subjectId }: PluginPanelProps) => {
  const scanning = useScanToOpen();
  const panel = usePluginSurface(
    { kind: "panel", pluginId, panelId, on, subjectId },
    scanning.host,
  );

  if (panel.surface === undefined) {
    return null;
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.from}>{t("common.fromPluginName", { pluginName })}</Text>
      {panel.problem === null ? null : <PluginNotice tone="danger" text={panel.problem} />}
      {scanning.address === null ? (
        <PluginSurface
          pluginId={pluginId}
          surface={panel.surface}
          onAct={panel.act}
          isActing={panel.isActing}
        />
      ) : (
        <ScanToConnect address={scanning.address} onDone={scanning.done} />
      )}
    </View>
  );
};

PluginPanel.displayName = "PluginPanel";

export { PluginPanel };
