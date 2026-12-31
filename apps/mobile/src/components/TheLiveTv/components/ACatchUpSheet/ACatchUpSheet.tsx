import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { ASheet } from "@ValenceMobile/components/ASheet/ASheet";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { channelTagsOf } from "@ValenceClient/live/channelTagsOf";
import { groupRecordingsByDay } from "@ValenceClient/live/groupRecordingsByDay";
import { liveClockTime } from "@ValenceClient/live/liveClockTime";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { t } from "@ValenceI18n/t";
import type { ACatchUpSheetProps } from "@ValenceMobile/components/TheLiveTv/components/ACatchUpSheet/ACatchUpSheet.types";

const styles = StyleSheet.create({
  days: { gap: 20, paddingBottom: 8 },
  row: { gap: 2, minHeight: 50, paddingHorizontal: 16, paddingVertical: 11 },
  waiting: { alignItems: "center", paddingVertical: 24 },
});

/**
 * A channel's earlier programmes that can still be caught up on, in a sheet from the channel list
 * rather than over the picture, titled by the channel: grouped by the day they were on, newest first
 * as a list reads, each with its title, when it was on, and what it is about where the guide says. The list is read only for the channel asked about, so a
 * provider is never asked for every channel's. Choosing one plays it from its start.
 *
 * @param channel - The channel, or nothing while the sheet is put away.
 * @param now - The time now, to name the days by.
 * @param onPlay - Told which programme to play, and on which channel.
 * @param onClose - Told to put the sheet away.
 */
const ACatchUpSheet = ({ channel, now, onPlay, onClose }: ACatchUpSheetProps) => {
  const colours = useTheColours();
  const [shown, setShown] = useState(channel);

  if (channel !== null && channel !== shown) {
    setShown(channel);
  }

  const recordings = useQuery({
    ...liveQueries.recordings(shown?.id ?? ""),
    enabled: shown !== null,
  });
  const days = groupRecordingsByDay(recordings.data ?? [], now);

  return (
    <ASheet
      isOpen={channel !== null}
      title={
        shown === null
          ? t("screens.liveTvPage.catchUp")
          : t("screens.liveTvPage.nameCatchUp", { name: channelTagsOf(shown.name).name })
      }
      onClose={onClose}
    >
      {recordings.isPending ? (
        <View style={styles.waiting}>
          <ASpinner colour={colours.textMuted} />
        </View>
      ) : recordings.isError ? (
        <Words tone="muted">{t("common.thatCouldNotBeRead")}</Words>
      ) : days.length === 0 ? (
        <Words tone="muted">{t("screens.liveTvPage.nothingToCatchUpOnYet")}</Words>
      ) : (
        <View style={styles.days}>
          {days.map((day) => (
            <AGroup key={day.day} title={day.day}>
              {day.recordings.map((recording) => (
                <Button
                  key={recording.startsAt}
                  tone="bare"
                  label={recording.title}
                  onPress={() => {
                    if (shown !== null) {
                      onPlay(shown, recording);
                    }
                  }}
                >
                  <View style={styles.row}>
                    <Words lines={1}>{recording.title}</Words>
                    <Words tone="muted" size="small">
                      {`${liveClockTime(recording.startsAt)} – ${liveClockTime(recording.endsAt)}`}
                    </Words>
                    {recording.description === null ? null : (
                      <Words tone="muted" size="small" lines={2}>
                        {recording.description}
                      </Words>
                    )}
                  </View>
                </Button>
              ))}
            </AGroup>
          ))}
        </View>
      )}
    </ASheet>
  );
};

ACatchUpSheet.displayName = "ACatchUpSheet";

export { ACatchUpSheet };
