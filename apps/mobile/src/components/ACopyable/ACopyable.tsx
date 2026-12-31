import { Check, Copy } from "@keyline-icons/react-native";
import { setStringAsync } from "expo-clipboard";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { t } from "@ValenceI18n/t";
import type { ACopyableProps } from "@ValenceMobile/components/ACopyable/ACopyable.types";

const SAID_FOR = 2000;

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  value: { flex: 1 },
  told: { alignItems: "center", flexDirection: "row", gap: 4 },
});

/**
 * Something to hand to another app, such as an address or a password, in a box that copies it to
 * the phone's clipboard when pressed and says so for a moment.
 *
 * @param value - What it holds and copies.
 * @param name - What that is, such as Address, for anybody who cannot see it.
 */
const ACopyable = ({ value, name }: ACopyableProps) => {
  const colours = useTheColours();
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return undefined;
    }

    const quiet = setTimeout(() => {
      setIsCopied(false);
    }, SAID_FOR);

    return () => {
      clearTimeout(quiet);
    };
  }, [isCopied]);

  return (
    <Button
      tone="bare"
      label={t("screens.appPasswordsPanel.copyName", { name })}
      onPress={() => {
        void setStringAsync(value)
          .then((isSet) => {
            setIsCopied(isSet);
          })
          .catch(() => {
            setIsCopied(false);
          });
      }}
    >
      <View style={[styles.box, { borderColor: isCopied ? colours.text : colours.border }]}>
        <View style={styles.value}>
          <Words>{value}</Words>
        </View>

        <View style={styles.told}>
          <Icon of={isCopied ? Check : Copy} size={16} colour={colours.textMuted} />
          <Words size="small" tone="muted">
            {isCopied ? t("common.copied") : t("common.copy")}
          </Words>
        </View>
      </View>
    </Button>
  );
};

ACopyable.displayName = "ACopyable";

export { ACopyable };
