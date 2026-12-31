import { StyleSheet, View } from "react-native";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { libraryGlyphOf } from "@ValenceNative/library/libraryGlyphOf";
import { Toggle } from "@ValenceMobile/components/Toggle/Toggle";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ALibrarySwitchProps } from "@ValenceMobile/components/ALibrarySwitch/ALibrarySwitch.types";

const ICON = 20;

const styles = StyleSheet.create({
  icon: { alignItems: "center", width: ICON },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  words: { flex: 1 },
});

/**
 * A library turned on or off, such as on the home page or out of hiding: its kind's icon, its name
 * and a switch.
 *
 * @param kind - What it holds, where that is known.
 * @param name - What it is called.
 * @param label - What the switch does, read out.
 * @param isOn - Whether it is on.
 * @param onToggle - Told it was turned on or off.
 */
const ALibrarySwitch = ({ kind, name, label, isOn, onToggle }: ALibrarySwitchProps) => {
  const colours = useTheColours();

  return (
    <View style={styles.row}>
      <View style={styles.icon}>
        <Icon of={libraryGlyphOf(kind)} colour={colours.text} size={ICON} />
      </View>

      <View style={styles.words}>
        <Words>{name}</Words>
      </View>

      <Toggle label={label} isOn={isOn} onToggle={onToggle} />
    </View>
  );
};

ALibrarySwitch.displayName = "ALibrarySwitch";

export { ALibrarySwitch };
