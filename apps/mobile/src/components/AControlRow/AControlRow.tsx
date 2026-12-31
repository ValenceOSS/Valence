import { StyleSheet, View } from "react-native";
import { Toggle } from "@ValenceMobile/components/Toggle/Toggle";
import { Words } from "@ValenceMobile/components/Words/Words";
import type { AControlRowProps } from "@ValenceMobile/components/AControlRow/AControlRow.types";

const styles = StyleSheet.create({
  row: { alignItems: "center", flexDirection: "row", gap: 12, padding: 16 },
  words: { flex: 1, gap: 4 },
});

/**
 * A setting that is on or off: what it is, a line on what it does, and its switch beside them.
 *
 * @param title - What it is.
 * @param detail - What it does.
 * @param label - The switch's name, for anybody who cannot see the row.
 * @param isOn - Whether it is on.
 * @param onToggle - Told it was switched.
 */
const AControlRow = ({ title, detail, label, isOn, onToggle }: AControlRowProps) => (
  <View style={styles.row}>
    <View style={styles.words}>
      <Words>{title}</Words>
      <Words size="small" tone="muted">
        {detail}
      </Words>
    </View>
    <Toggle label={label} isOn={isOn} onToggle={onToggle} />
  </View>
);

AControlRow.displayName = "AControlRow";

export { AControlRow };
