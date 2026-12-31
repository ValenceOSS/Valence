import { StyleSheet, Text } from "react-native";
import { History } from "@keyline-icons/react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { SettingGroup } from "@ValenceTv/components/SettingGroup/SettingGroup";
import { SettingRow } from "@ValenceTv/components/SettingRow/SettingRow";
import { AccountPane } from "@ValenceTv/screens/Account/components/AccountPane/AccountPane";
import { YourHistory } from "@ValenceTv/screens/Account/components/YourHistory/YourHistory";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { HistoryPageProps } from "@ValenceTv/screens/Account/components/HistoryPage/HistoryPage.types";
import { t } from "@ValenceI18n/t";

/**
 * What the profile watching has watched lately, as a page of its account: a row of what it
 * watched last, and beneath it the whole history on a page of its own, or a line saying what
 * will show here while it has watched nothing.
 *
 * @param onOpen - Told which film or programme a chosen viewing was.
 * @param onHistory - Told when the whole history is wanted.
 * @param onTop - Told when the remote lands on the page's first row.
 * @param onBelow - Told when the remote lands on any row beneath it.
 * @param isReady - Whether to build what is on it, or show its shape while the remote is passing.
 */
const HistoryPage = ({ onOpen, onHistory, onTop, onBelow, isReady }: HistoryPageProps) => {
  const history = useInfiniteQuery(viewingQueries.history());
  const hasHistory = (history.data?.pages.flat().length ?? 0) > 0;

  if (history.isSuccess && !hasHistory) {
    return (
      <AccountPane title={t("common.history")}>
        <Text style={styles.nothing}>{t("tv.watchHistory.whatYouWatchShowsUpHere")}</Text>
      </AccountPane>
    );
  }

  return (
    <AccountPane title={t("common.history")}>
      <YourHistory onOpen={onOpen} onFocus={onTop} isReady={isReady} />

      <SettingGroup>
        <SettingRow
          label={t("common.watchHistory")}
          icon={History}
          opensAList
          onFocus={hasHistory ? onBelow : onTop}
          onPress={onHistory}
        />
      </SettingGroup>
    </AccountPane>
  );
};

HistoryPage.displayName = "HistoryPage";

const styles = StyleSheet.create({
  nothing: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
  },
});

export { HistoryPage };
