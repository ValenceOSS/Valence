import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BookOpen, Film, Headphones } from "@keyline-icons/react-native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { historyRangeName } from "@ValenceClient/history/historyRangeName";
import { statisticsOf } from "@ValenceClient/history/statisticsOf";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import {
  HISTORY_SUMMARY_RANGES,
  HistorySummaryRangeSchema,
} from "@ValenceContracts/schemas/HistorySummary";
import type { HistorySummaryRange } from "@ValenceContracts/schemas/HistorySummary";
import { giveFocusTo } from "@ValenceTv/navigation/giveFocusTo";
import { ChoicePanel } from "@ValenceTv/components/ChoicePanel/ChoicePanel";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { SettingGroup } from "@ValenceTv/components/SettingGroup/SettingGroup";
import { SettingRow } from "@ValenceTv/components/SettingRow/SettingRow";
import { AccountPane } from "@ValenceTv/screens/Account/components/AccountPane/AccountPane";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { tokens } from "@ValenceTv/theme/tokens";
import type { StatisticsPageProps } from "@ValenceTv/screens/Account/components/StatisticsPage/StatisticsPage.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const ICONS = { watching: Film, music: Headphones, books: BookOpen } as const;

/**
 * What the profile watching has watched, heard and read, as a page of its account: how far back to
 * look, which opens a list of the last week, month or year or all time, and beneath it a row for
 * each kind of library the server has, with its counts and the time spent on it. Starts on all
 * time, and keeps the figures it has while another range is read, so the page does not empty and
 * refill.
 *
 * @param onTop - Told when the remote lands on the page's first row.
 */
const StatisticsPage = ({ onTop }: StatisticsPageProps) => {
  const [range, setRange] = useState<HistorySummaryRange>("all");
  const [isChoosing, setIsChoosing] = useState(false);
  const rangeRow = useRef<View>(null);
  const libraries = useQuery(libraryQueries.all()).data ?? [];
  const summary = useQuery({
    ...viewingQueries.summary(range),
    placeholderData: keepPreviousData,
  }).data;
  const rows =
    summary === undefined
      ? []
      : statisticsOf(summary, new Set(libraries.map((library) => library.kind)));

  const close = () => {
    giveFocusTo(rangeRow.current);
    setIsChoosing(false);
  };

  return (
    <AccountPane
      title={t("common.statistics")}
      onCloseList={close}
      list={
        isChoosing ? (
          <ChoicePanel
            title={t("screens.adminArea.statisticsRangeChoice.howFarBackToLook")}
            onClose={close}
            choices={HISTORY_SUMMARY_RANGES.map((one) => ({
              id: one,
              label: historyRangeName(one),
              isCurrent: one === range,
            }))}
            onChoose={(id) => {
              const chosen = HistorySummaryRangeSchema.safeParse(id);

              if (chosen.success) {
                setRange(chosen.data);
              }

              close();
            }}
          />
        ) : null
      }
    >
      <SettingGroup>
        <SettingRow
          ref={rangeRow}
          label={t("screens.adminArea.statisticsRangeChoice.howFarBackToLook")}
          detail={historyRangeName(range)}
          opensAList
          onFocus={onTop}
          onPress={() => {
            setIsChoosing(true);
          }}
        />
      </SettingGroup>

      {summary !== undefined && rows.length === 0 ? (
        <Text style={styles.nothing}>{t("screens.accountArea.nothingInThisTime")}</Text>
      ) : null}

      {rows.length === 0 ? null : (
        <SettingGroup>
          {rows.map((row) => (
            <View key={row.id} style={styles.row}>
              <Icon of={ICONS[row.id]} size={36} colour={tokens.colours.text} />

              <View style={styles.said}>
                <Text style={styles.title}>{row.title}</Text>
                <Text style={styles.line}>{row.line}</Text>
              </View>

              {row.time === null ? null : <Text style={styles.time}>{row.time}</Text>}
            </View>
          ))}
        </SettingGroup>
      )}
    </AccountPane>
  );
};

StatisticsPage.displayName = "StatisticsPage";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
  },
  said: { flex: 1, gap: 2 },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    fontWeight: "600",
  },
  line: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
  },
  time: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  nothing: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    paddingHorizontal: tokens.space.md,
  },
});

export { StatisticsPage };
