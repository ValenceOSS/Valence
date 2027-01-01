import { History, X } from "@keyline-icons/react-native";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@ValenceTv/components/Button/Button";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { RecentSearchesProps } from "@ValenceTv/screens/Search/components/RecentSearches/RecentSearches.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

/**
 * What was searched for lately, each to be searched again or forgotten with the remote.
 *
 * @param searches - What was searched for, newest first.
 * @param onChoose - Told to search for one again.
 * @param onForget - Told to forget one.
 * @param onClear - Told to forget them all.
 */
const RecentSearches = ({ searches, onChoose, onForget, onClear }: RecentSearchesProps) =>
  searches.length === 0 ? null : (
    <View style={styles.list}>
      <Text style={styles.heading}>{t("common.recentSearches")}</Text>

      {searches.map((one) => (
        <View key={one.words} style={styles.row}>
          <Button
            label={one.words}
            icon={History}
            variant="soft"
            size="md"
            onPress={() => {
              onChoose(one.words);
            }}
          />
          <Button
            label={t("common.removeWordsFromRecentSearches", { words: one.words })}
            icon={X}
            variant="subtle"
            size="md"
            isIconOnly
            onPress={() => {
              onForget(one.words);
            }}
          />
        </View>
      ))}

      <Button label={t("common.clearAll")} variant="secondary" size="md" onPress={onClear} />
    </View>
  );

RecentSearches.displayName = "RecentSearches";

const styles = StyleSheet.create({
  list: { paddingHorizontal: tokens.space.edge, gap: tokens.space.md, alignItems: "flex-start" },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    ...lineOnAndroid(tokens.type.heading),
    fontWeight: "600",
  },
  row: { flexDirection: "row", alignItems: "center", gap: tokens.space.md },
});

export { RecentSearches };
