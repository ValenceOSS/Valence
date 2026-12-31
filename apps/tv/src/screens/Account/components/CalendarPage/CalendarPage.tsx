import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { groupCalendarByDay } from "@ValenceClient/calendar/groupCalendarByDay";
import { nameTheDay } from "@ValenceClient/calendar/nameTheDay";
import { calendarQueries } from "@ValenceClient/query/calendarQueries";
import { addDays } from "@ValenceCore/functions/addDays";
import { localDayOf } from "@ValenceCore/functions/localDayOf";
import { CALENDAR_PICTURE } from "@ValenceTv/screens/Account/components/CalendarCard/CALENDAR_PICTURE";
import { ShelfSkeleton } from "@ValenceTv/screens/Account/components/ShelfSkeleton/ShelfSkeleton";
import { AccountPane } from "@ValenceTv/screens/Account/components/AccountPane/AccountPane";
import { CalendarDayShelf } from "@ValenceTv/screens/Account/components/CalendarDayShelf/CalendarDayShelf";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { tokens } from "@ValenceTv/theme/tokens";
import type { CalendarPageProps } from "@ValenceTv/screens/Account/components/CalendarPage/CalendarPage.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const UPCOMING_DAYS = 60;

const DAYS_AT_A_TIME = 7;

/**
 * The release calendar, as a page of somebody's account: what comes out over the next two months,
 * a shelf of wide cards for each day with anything on it, each opening its page when chosen. It
 * builds a week of days at a time, the next as the remote nears the last, so a calendar of daily
 * programmes does not build two months of shelves before it shows.
 *
 * @param onOpen - Told which entry was chosen.
 * @param onTop - Told when the remote lands on the first day.
 * @param onBelow - Told when the remote lands on any day after it.
 * @param isReady - Whether to build what is on it, or show its shape while the remote is passing.
 */
const CalendarPage = ({ onOpen, onTop, onBelow, isReady }: CalendarPageProps) => {
  const today = localDayOf();
  const asked = useQuery(
    calendarQueries.releases(today, addDays(today, UPCOMING_DAYS - 1), "mine"),
  );
  const days = groupCalendarByDay(asked.data ?? []);
  const [reach, setReach] = useState(DAYS_AT_A_TIME);

  return (
    <AccountPane title={t("common.calendar")}>
      {asked.isPending || !isReady ? (
        <>
          <ShelfSkeleton hasName {...CALENDAR_PICTURE} />
          <ShelfSkeleton hasName {...CALENDAR_PICTURE} />
        </>
      ) : asked.isError ? (
        <Text style={styles.nothing}>{t("common.thoseCouldNotBeRead")}</Text>
      ) : days.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.nothing}>{t("common.nothingComesOutOnTheseDays")}</Text>
          <Text style={styles.hint}>{t("common.episodesAndRequestsAppearHere")}</Text>
        </View>
      ) : (
        days.slice(0, reach).map((day, at) => (
          <CalendarDayShelf
            key={day.date}
            day={day}
            name={nameTheDay(day.date, today)}
            onFocus={() => {
              if (at === 0) {
                onTop();
              } else {
                onBelow();
              }

              if (at >= reach - 2) {
                setReach(reach + DAYS_AT_A_TIME);
              }
            }}
            onOpen={onOpen}
          />
        ))
      )}
    </AccountPane>
  );
};

CalendarPage.displayName = "CalendarPage";

const styles = StyleSheet.create({
  empty: { gap: tokens.space.xs },
  nothing: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
  },
  hint: {
    ...OVER_THE_LIGHTS,
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
  },
});

export { CalendarPage };
