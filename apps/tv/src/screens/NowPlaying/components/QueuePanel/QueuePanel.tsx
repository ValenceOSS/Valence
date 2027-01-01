import { FlatList, StyleSheet, Text } from "react-native";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { TrackRow } from "@ValenceTv/components/TrackRow/TrackRow";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { QueuePanelProps } from "@ValenceTv/screens/NowPlaying/components/QueuePanel/QueuePanel.types";
import { t } from "@ValenceI18n/t";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const WIDTH = 820;

/**
 * What plays after this song, in a panel down the right of the screen as the player's settings
 * are: every song still to come, in the order it will play, and choosing one plays it now. Menu
 * closes the panel, and the remote stays inside it until then.
 *
 * @param upcoming - The songs still to come, each with where it sits in the order.
 * @param picks - The songs smart shuffle mixed in, which are marked as such.
 * @param onJump - Told where in the order the chosen song sits.
 */
const QueuePanel = ({ upcoming, picks, onJump }: QueuePanelProps) => (
  <FocusGuide style={styles.panel} trapsLeft trapsRight trapsUp trapsDown>
    <FadeIn>
      <Text style={styles.title}>{t("common.upNext")}</Text>

      {upcoming.length === 0 ? (
        <Text style={styles.empty}>{t("tv.nowPlaying.queuePanel.nothingPlaysAfterThisSong")}</Text>
      ) : (
        <FlatList
          data={upcoming}
          keyExtractor={(entry) => `${entry.at.toString()}:${entry.track.id}`}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <TrackRow
              track={item.track}
              place={index}
              isCurrent={false}
              isPlaying={false}
              isPick={picks.includes(item.track.id)}
              onPress={() => {
                onJump(item.at);
              }}
            />
          )}
        />
      )}
    </FadeIn>
  </FocusGuide>
);

QueuePanel.displayName = "QueuePanel";

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: WIDTH,
    paddingTop: tokens.space.xl,
    paddingHorizontal: tokens.space.lg,
    backgroundColor: "rgba(12,12,12,0.92)",
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    ...lineOnAndroid(tokens.type.heading),
    fontWeight: "700",
    marginBottom: tokens.space.md,
    paddingHorizontal: tokens.space.md,
  },
  empty: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    paddingHorizontal: tokens.space.md,
  },
  list: { gap: tokens.space.xs, paddingBottom: tokens.space.xl },
});

export { QueuePanel };
