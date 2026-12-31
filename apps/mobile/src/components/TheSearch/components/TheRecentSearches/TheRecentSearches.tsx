import { History, X } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheRecentSearchesProps } from "@ValenceMobile/components/TheSearch/components/TheRecentSearches/TheRecentSearches.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  heading: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  row: { alignItems: "center", flexDirection: "row", gap: 8 },
  choice: { flex: 1 },
  said: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 10 },
  words: { flex: 1 },
  forget: { padding: 10 },
});

/**
 * What was searched for lately, each to be searched again or forgotten.
 *
 * @param searches - What was searched for, newest first.
 * @param onChoose - Told to search for one again.
 * @param onForget - Told to forget one.
 * @param onClear - Told to forget them all.
 */
const TheRecentSearches = ({ searches, onChoose, onForget, onClear }: TheRecentSearchesProps) => {
  const colours = useTheColours();

  if (searches.length === 0) {
    return null;
  }

  return (
    <View>
      <View style={styles.heading}>
        <Words size="small" isStrong>
          {t("common.recentSearches")}
        </Words>
        <Button tone="quiet" onPress={onClear}>
          {t("common.clearAll")}
        </Button>
      </View>

      {searches.map((one) => (
        <View key={one.words} style={styles.row}>
          <View style={styles.choice}>
            <Button
              tone="bare"
              isWide
              label={one.words}
              onPress={() => {
                onChoose(one.words);
              }}
            >
              <View style={styles.said}>
                <Icon of={History} size={18} colour={colours.textMuted} />
                <View style={styles.words}>
                  <Words>{one.words}</Words>
                </View>
              </View>
            </Button>
          </View>
          <Button
            tone="bare"
            label={t("common.removeWordsFromRecentSearches", { words: one.words })}
            onPress={() => {
              onForget(one.words);
            }}
          >
            <View style={styles.forget}>
              <Icon of={X} size={18} colour={colours.textMuted} />
            </View>
          </Button>
        </View>
      ))}
    </View>
  );
};

TheRecentSearches.displayName = "TheRecentSearches";

export { TheRecentSearches };
