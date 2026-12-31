import { Check, Copy } from "@keyline-icons/react-native";
import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { Words } from "@ValenceMobile/components/Words/Words";
import { MONOSPACE } from "@ValenceMobile/theme/MONOSPACE";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { t } from "@ValenceI18n/t";
import type { ASecretToKeepProps } from "@ValenceMobile/components/ASecretToKeep/ASecretToKeep.types";

const styles = StyleSheet.create({
  one: { gap: 6 },
  section: { gap: 14, padding: 16 },
  box: { borderRadius: 12, padding: 14 },
  value: { fontFamily: MONOSPACE, fontSize: 15, lineHeight: 22 },
});

/**
 * Something just made that is shown only this once, such as a key or an app password: what to do
 * with it, each part of it in a typeface whose letters cannot be mistaken for one another, a row to
 * copy each, and one to say it is kept.
 *
 * @param says - What to do with it.
 * @param secrets - Its parts, each with its name.
 * @param onDone - Told it is kept.
 */
const ASecretToKeep = ({ says, secrets, onDone }: ASecretToKeepProps) => {
  const colours = useTheColours();
  const [copied, setCopied] = useState<string | null>(null);
  const isOne = secrets.length === 1;

  return (
    <AGroup>
      <View style={styles.section}>
        <Words isStrong>{says}</Words>
        {secrets.map((secret) => (
          <View key={secret.name} style={styles.one}>
            {isOne ? null : (
              <Words size="small" tone="muted">
                {secret.name}
              </Words>
            )}
            <View style={[styles.box, { backgroundColor: colours.surface }]}>
              <Text style={[styles.value, { color: colours.text }]} selectable>
                {secret.value}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {secrets.map((secret) => (
        <AnAccountRow
          key={secret.name}
          icon={Copy}
          says={isOne ? t("common.copyToClipboard") : secret.name}
          value={copied === secret.name ? t("common.copied") : t("common.copy")}
          onPress={() => {
            void setStringAsync(secret.value).then(() => {
              setCopied(secret.name);
            });
          }}
        />
      ))}
      <AnAccountRow icon={Check} says={t("common.done")} onPress={onDone} />
    </AGroup>
  );
};

ASecretToKeep.displayName = "ASecretToKeep";

export { ASecretToKeep };
