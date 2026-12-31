import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ClockPlus } from "@keyline-icons/react-native";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";
import type { MoreTime } from "@ValenceContracts/schemas/ScreenTime";
import { ABottomSheet } from "@ValenceMobile/components/ABottomSheet/ABottomSheet";
import { ADurationWheels } from "@ValenceMobile/components/ADurationWheels/ADurationWheels";
import { Button } from "@ValenceMobile/components/Button/Button";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { Words } from "@ValenceMobile/components/Words/Words";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ATodaysScreenTimeProps } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/components/ATodaysScreenTime/ATodaysScreenTime.types";
import { t } from "@ValenceI18n/t";

const FIRST_MORE = 15;

const styles = StyleSheet.create({
  asking: { gap: 12, paddingBottom: 12 },
  bar: { borderRadius: 4, height: 8, overflow: "hidden" },
  figure: { alignItems: "baseline", columnGap: 6, flexDirection: "row", flexWrap: "wrap" },
  fill: { borderRadius: 4, height: "100%" },
  line: { height: StyleSheet.hairlineWidth },
  standing: { gap: 12, padding: 16 },
});

/**
 * A length of time as a person says it, such as 35 min or 1 h 20 min.
 *
 * @param seconds - How long.
 * @returns The words.
 */
const spoken = (seconds: number) => hoursInWords(seconds / 3600);

/**
 * Where a profile stands with its screen time today, at the head of its screen time page: how long
 * it has watched, large, against today's allowance, a bar filling towards it, which turns red once
 * it is used up, and a quieter line on what is left, that time is up, that it is bedtime, or that
 * today has no limit; then a row that gives it more time for today only, chosen in a sheet on
 * wheels of hours and minutes.
 *
 * @param name - The profile's name, to say whose time it is.
 * @param today - Where it stands today.
 * @param giving - How many minutes are being given now, while they are, or nothing.
 * @param onGiveMore - Told to give it this many more minutes today.
 */
const ATodaysScreenTime = ({ name, today, giving, onGiveMore }: ATodaysScreenTimeProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const allowance = today.allowanceSeconds;
  const isUp = today.state === "up" || (today.leftSeconds !== null && today.leftSeconds === 0);
  const isBedtime = today.state === "bedtime" && today.bedtime !== null;
  const title = t("phone.theScreenTime.addTimeForName", { name });

  const [isAsking, setIsAsking] = useState(false);
  const [more, setMore] = useState(FIRST_MORE);

  const give = (minutes: MoreTime["minutes"]) => {
    setIsAsking(false);
    onGiveMore(minutes);
  };

  const share =
    allowance === null || allowance === 0 ? 0 : Math.min(1, today.usedSeconds / allowance);

  return (
    <>
      <View style={styles.standing}>
        <View style={styles.figure}>
          <Words size="title">{spoken(today.usedSeconds)}</Words>
          <Words tone="muted">
            {allowance === null
              ? t("phone.theScreenTime.usedToday")
              : t("phone.theScreenTime.ofAllowance", { allowance: spoken(allowance) })}
          </Words>
        </View>

        {allowance === null ? null : (
          <View style={[styles.bar, { backgroundColor: colours.border }]}>
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: isUp ? colours.danger : colours.text,
                  width: `${share * 100}%`,
                },
              ]}
            />
          </View>
        )}

        <Words size="small" tone={isUp && !isBedtime ? "danger" : "muted"}>
          {isBedtime && today.bedtime !== null
            ? t("phone.theScreenTime.bedtimeUntil", { until: clockTimeOf(today.bedtime.until) })
            : isUp
              ? t("phone.theScreenTime.timeIsUpForToday")
              : today.leftSeconds === null
                ? t("phone.theScreenTime.noLimitToday")
                : t("common.durationLeft", { timeLeft: spoken(today.leftSeconds) })}
        </Words>
      </View>

      <View
        style={[
          styles.line,
          { backgroundColor: isDark ? "rgba(255, 255, 255, 0.1)" : colours.border },
        ]}
      />

      <AnAccountRow
        icon={ClockPlus}
        says={t("phone.theScreenTime.addTime")}
        onPress={() => {
          if (giving === null) {
            setIsAsking(true);
          }
        }}
      />

      <ABottomSheet
        isOpen={isAsking}
        label={title}
        title={title}
        onClose={() => {
          setIsAsking(false);
        }}
      >
        <View style={styles.asking}>
          <ADurationWheels minutes={more} mostHours={12} onChange={setMore} />
          <Button
            tone="bold"
            isWide
            onPress={() => {
              give(more);
            }}
          >
            {t("phone.theScreenTime.addSomeTime", { time: spoken(more * 60) })}
          </Button>
        </View>
      </ABottomSheet>
    </>
  );
};

ATodaysScreenTime.displayName = "ATodaysScreenTime";

export { ATodaysScreenTime };
