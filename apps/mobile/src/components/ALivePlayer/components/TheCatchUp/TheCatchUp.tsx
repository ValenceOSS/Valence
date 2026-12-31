import { useQuery } from "@tanstack/react-query";
import { Play } from "@keyline-icons/react-native/fill";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { AChoiceMenu } from "@ValenceMobile/components/AChoiceMenu/AChoiceMenu";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { PLAYER_LOOK } from "@ValenceMobile/components/Watching/PLAYER_LOOK";
import { APlayerPanel } from "@ValenceMobile/components/Watching/components/APlayerPanel/APlayerPanel";
import { groupRecordingsByDay } from "@ValenceClient/live/groupRecordingsByDay";
import { liveClockTime } from "@ValenceClient/live/liveClockTime";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { t } from "@ValenceI18n/t";
import type { TheCatchUpProps } from "@ValenceMobile/components/ALivePlayer/components/TheCatchUp/TheCatchUp.types";

const CARD_WIDE = 240;

const DESCRIPTION_LINE = 17;

const { colours } = PLAYER_LOOK;

const styles = StyleSheet.create({
  backToLiveRoom: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  backToLive: {
    color: colours.text,
    fontFamily: FONTS.sans.semibold,
    fontSize: 15,
    lineHeight: 18,
  },
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "transparent",
    borderRadius: 12,
    borderWidth: 2,
    gap: 6,
    padding: 14,
    width: CARD_WIDE,
  },
  cardChosen: { borderColor: colours.text },
  description: {
    color: colours.quiet,
    fontFamily: FONTS.sans.semibold,
    fontSize: 13,
    lineHeight: DESCRIPTION_LINE,
    minHeight: 2 * DESCRIPTION_LINE,
  },
  heading: PLAYER_LOOK.styles.heading,
  now: { alignItems: "center", flexDirection: "row", gap: 6, marginTop: 4 },
  unseen: { opacity: 0 },
  nowLabel: { color: colours.text, fontFamily: FONTS.sans.bold, fontSize: 13 },
  row: { gap: 16, paddingRight: 24, paddingTop: 16 },
  said: {
    color: colours.quiet,
    fontFamily: FONTS.sans.semibold,
    fontSize: 16,
    paddingVertical: 24,
  },
  times: {
    color: colours.text,
    fontFamily: FONTS.sans.bold,
    fontSize: 22,
    fontVariant: ["tabular-nums"],
  },
  title: { color: colours.text, fontFamily: FONTS.sans.bold, fontSize: 15 },
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    marginRight: 44,
  },
  waiting: { alignItems: "flex-start", paddingVertical: 24 },
});

/**
 * The channel's earlier programmes that can still be caught up on, along the foot of the picture so
 * the channel stays in view above them, laid out as the episodes are while a film plays: the
 * system's own menu for the day, opening on the day of the programme playing or the latest, and that
 * day's programmes as cards along a line, earliest to latest as a timeline reads, opening at the one
 * playing or the latest, each led
 * by its times, then its title and what it is about, the one playing marked. While one plays, a way
 * back to the channel live sits beside the day.
 *
 * @param channelId - The channel.
 * @param now - The time now, to name the days by.
 * @param playing - The programme playing, or nothing while the channel plays live.
 * @param onPlay - Told to play a programme from its start.
 * @param onBackToLive - Told to go back to the channel live.
 * @param onClose - Told to put the panel away.
 */
const TheCatchUp = ({
  channelId,
  now,
  playing,
  onPlay,
  onBackToLive,
  onClose,
}: TheCatchUpProps) => {
  const recordings = useQuery(liveQueries.recordings(channelId));
  const days = groupRecordingsByDay(recordings.data ?? [], now);
  const playingDay = days.findIndex((day) =>
    day.recordings.some((recording) => recording.startsAt === playing?.startsAt),
  );
  const [chosenDay, setChosenDay] = useState<number | null>(null);
  const shown = chosenDay ?? Math.max(playingDay, 0);
  const day = days[shown] ?? days[0];
  const row = useRef<ScrollViewInstance>(null);
  const settledOn = useRef<number | null>(null);
  const isPlayingThatDay = shown === playingDay;

  return (
    <APlayerPanel label={t("screens.liveTvPage.catchUp")} onClose={onClose} isAlongTheFoot>
      <View>
        <View style={styles.top}>
          {days.length > 1 ? (
            <AChoiceMenu
              label={t("screens.liveTvPage.catchUp")}
              isDark
              items={days.map((one, at) => ({ id: at.toString(), label: one.day }))}
              value={shown.toString()}
              onSelect={(id) => {
                setChosenDay(Number(id));
              }}
            />
          ) : (
            <Text style={styles.heading}>{day?.day ?? t("screens.liveTvPage.catchUp")}</Text>
          )}

          {playing === null ? null : (
            <Button tone="bare" label={t("screens.liveTvPage.backToLive")} onPress={onBackToLive}>
              <View style={styles.backToLiveRoom}>
                <Text style={styles.backToLive}>{t("screens.liveTvPage.backToLive")}</Text>
              </View>
            </Button>
          )}
        </View>

        {recordings.isPending ? (
          <View style={styles.waiting}>
            <ASpinner colour={colours.text} />
          </View>
        ) : recordings.isError ? (
          <Text style={styles.said}>{t("common.thatCouldNotBeRead")}</Text>
        ) : day === undefined ? (
          <Text style={styles.said}>{t("screens.liveTvPage.nothingToCatchUpOnYet")}</Text>
        ) : (
          <ScrollView
            ref={row}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
            onContentSizeChange={() => {
              if (settledOn.current !== shown && !isPlayingThatDay) {
                settledOn.current = shown;
                row.current?.scrollToEnd({ animated: false });
              }
            }}
          >
            {[...day.recordings].reverse().map((recording) => {
              const isPlaying = recording.startsAt === playing?.startsAt;

              return (
                <View
                  key={recording.startsAt}
                  onLayout={({ nativeEvent }) => {
                    if (isPlaying && settledOn.current !== shown) {
                      settledOn.current = shown;
                      row.current?.scrollTo({ x: nativeEvent.layout.x, animated: false });
                    }
                  }}
                >
                  <Button
                    tone="bare"
                    label={recording.title}
                    onPress={() => {
                      onPlay(recording);
                    }}
                  >
                    <View style={[styles.card, isPlaying && styles.cardChosen]}>
                      <Text style={styles.times}>
                        {`${liveClockTime(recording.startsAt)} – ${liveClockTime(recording.endsAt)}`}
                      </Text>
                      <Text style={styles.title} numberOfLines={2}>
                        {recording.title}
                      </Text>
                      <Text style={styles.description} numberOfLines={2}>
                        {recording.description ?? ""}
                      </Text>
                      <View
                        style={[styles.now, !isPlaying && styles.unseen]}
                        accessibilityElementsHidden={!isPlaying}
                        importantForAccessibility={isPlaying ? "auto" : "no-hide-descendants"}
                      >
                        <Icon of={Play} size={16} colour={colours.text} />
                        <Text style={styles.nowLabel}>{t("phone.watching.playingNow")}</Text>
                      </View>
                    </View>
                  </Button>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </APlayerPanel>
  );
};

TheCatchUp.displayName = "TheCatchUp";

export { TheCatchUp };
