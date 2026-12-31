import { StyleSheet, View } from "react-native";
import { AChoiceMenu } from "@ValenceMobile/components/AChoiceMenu/AChoiceMenu";
import { Words } from "@ValenceMobile/components/Words/Words";
import type { AChoiceRowProps } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/components/AChoiceRow/AChoiceRow.types";

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  said: { flex: 1 },
});

/**
 * One setting chosen from a few, as a row: what it is, and the choice at its end in quieter ink, as
 * a settings row's value is, opening onto the rest.
 *
 * @param title - What is being chosen, which also names the choice for anybody who cannot see it.
 * @param items - What there is to choose from.
 * @param value - Which is chosen.
 * @param onSelect - Told which was chosen.
 */
const AChoiceRow = ({ title, items, value, onSelect }: AChoiceRowProps) => (
  <View style={styles.row}>
    <View style={styles.said}>
      <Words>{title}</Words>
    </View>
    <AChoiceMenu label={title} items={items} value={value} onSelect={onSelect} isPlain />
  </View>
);

AChoiceRow.displayName = "AChoiceRow";

export { AChoiceRow };
