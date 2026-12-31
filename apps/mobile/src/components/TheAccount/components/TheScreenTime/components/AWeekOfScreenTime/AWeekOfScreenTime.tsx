import { StyleSheet, View } from "react-native";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import { SCREEN_TIME_COLOURS } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/SCREEN_TIME_COLOURS";
import { Words } from "@ValenceMobile/components/Words/Words";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AWeekOfScreenTimeProps } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/components/AWeekOfScreenTime/AWeekOfScreenTime.types";
import { t } from "@ValenceI18n/t";

const TALL = 96;

const KINDS = ["video", "music", "books", "reading"] as const;

const styles = StyleSheet.create({
  bar: { borderRadius: 4, flexDirection: "column-reverse", gap: 2, overflow: "hidden", width: 18 },
  bars: { alignItems: "flex-end", flexDirection: "row", height: TALL },
  day: { alignItems: "center", flex: 1, gap: 6 },
  dot: { borderRadius: 4, height: 8, width: 8 },
  key: { alignItems: "center", flexDirection: "row", gap: 6 },
  keys: { columnGap: 16, flexDirection: "row", flexWrap: "wrap", rowGap: 8 },
  average: { gap: 2 },
  whole: { gap: 14, padding: 16 },
});

/**
 * A day as the server names it, at its middle, so its name is that day's in any zone.
 *
 * @param day - The day, such as `2026-12-16`.
 * @returns Its short name, such as Mon.
 */
const shortDay = (day: string) =>
  new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" }).format(
    Date.parse(`${day}T12:00:00Z`),
  );

/**
 * A profile's last week of screen time: its daily average, large, then a bar a day, as tall as the
 * time that day against the longest, split between watching, listening to music, listening to books
 * and reading in their own colours, with each day's short name beneath, today's in full ink, and a
 * key to the colours of what was used. The bars are read out as how long each day came to.
 *
 * @param days - Each day's time, oldest first.
 */
const AWeekOfScreenTime = ({ days }: AWeekOfScreenTimeProps) => {
  const colours = useTheColours();
  const painted =
    SCREEN_TIME_COLOURS[colours.surface === theColours.dark.surface ? "dark" : "light"];
  const secondsOf = (day: AWeekOfScreenTimeProps["days"][number], kind: (typeof KINDS)[number]) =>
    kind === "video"
      ? day.videoSeconds
      : kind === "music"
        ? day.musicSeconds
        : kind === "books"
          ? day.booksSeconds
          : day.readingSeconds;
  const totalOf = (day: AWeekOfScreenTimeProps["days"][number]) =>
    KINDS.reduce((sum, kind) => sum + secondsOf(day, kind), 0);
  const longest = Math.max(1, ...days.map(totalOf));
  const average =
    days.length === 0 ? 0 : days.reduce((sum, day) => sum + totalOf(day), 0) / days.length;
  const used = KINDS.filter((kind) => days.some((day) => secondsOf(day, kind) > 0));
  const todayIs = days.at(-1)?.day;
  const names = {
    video: t("common.video"),
    music: t("common.music"),
    books: t("common.books"),
    reading: t("common.reading"),
  };

  return (
    <View style={styles.whole}>
      <View style={styles.average}>
        <Words size="small" tone="muted">
          {t("phone.theScreenTime.dailyAverage")}
        </Words>
        <Words size="heading">{hoursInWords(average / 3600)}</Words>
      </View>

      <View
        style={styles.bars}
        accessible
        accessibilityLabel={[
          t("screens.householdProfiles.screenTimeEachDay"),
          ...days.map((day) => `${shortDay(day.day)} ${hoursInWords(totalOf(day) / 3600)}`),
        ].join(", ")}
      >
        {days.map((day) => (
          <View key={day.day} style={styles.day}>
            <View
              style={[
                styles.bar,
                {
                  backgroundColor: totalOf(day) === 0 ? colours.border : "transparent",
                  height: Math.max(4, (totalOf(day) / longest) * (TALL - 22)),
                },
              ]}
            >
              {KINDS.filter((kind) => secondsOf(day, kind) > 0).map((kind) => (
                <View
                  key={kind}
                  style={{ backgroundColor: painted[kind], flexGrow: secondsOf(day, kind) }}
                />
              ))}
            </View>
            <Words size="small" {...(day.day === todayIs ? {} : { tone: "muted" as const })}>
              {shortDay(day.day)}
            </Words>
          </View>
        ))}
      </View>

      {used.length === 0 ? null : (
        <View style={styles.keys}>
          {used.map((kind) => (
            <View key={kind} style={styles.key}>
              <View style={[styles.dot, { backgroundColor: painted[kind] }]} />
              <Words size="small" tone="muted">
                {names[kind]}
              </Words>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

AWeekOfScreenTime.displayName = "AWeekOfScreenTime";

export { AWeekOfScreenTime };
