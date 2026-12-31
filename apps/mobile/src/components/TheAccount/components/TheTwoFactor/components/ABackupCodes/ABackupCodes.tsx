import { StyleSheet, Text, View } from "react-native";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { MONOSPACE } from "@ValenceMobile/theme/MONOSPACE";
import type { ABackupCodesProps } from "@ValenceMobile/components/TheAccount/components/TheTwoFactor/components/ABackupCodes/ABackupCodes.types";

const styles = StyleSheet.create({
  code: { fontFamily: MONOSPACE, fontSize: 16 },
  codes: { flexDirection: "row", flexWrap: "wrap", rowGap: 12 },
  number: { fontSize: 13, fontVariant: ["tabular-nums"], minWidth: 22 },
  one: { alignItems: "baseline", flexDirection: "row", gap: 6, width: "50%" },
});

/**
 * The backup codes two-factor authentication was turned on with, numbered in two columns in a
 * typeface whose letters cannot be mistaken for one another, and held to be selected and copied.
 *
 * @param codes - The codes.
 */
const ABackupCodes = ({ codes }: ABackupCodesProps) => {
  const colours = useTheColours();

  return (
    <View style={styles.codes}>
      {codes.map((code, at) => (
        <View key={code} style={styles.one}>
          <Text
            style={[styles.number, { color: colours.textMuted }]}
          >{`${(at + 1).toString()}.`}</Text>
          <Text style={[styles.code, { color: colours.text }]} selectable>
            {code}
          </Text>
        </View>
      ))}
    </View>
  );
};

ABackupCodes.displayName = "ABackupCodes";

export { ABackupCodes };
