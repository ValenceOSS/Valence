import { StyleSheet, Text, View } from "react-native";
import { describeWhen } from "@ValenceClient/history/describeWhen";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { HISTORY_CARD_WIDTH } from "@ValenceTv/components/HistoryCard/HISTORY_CARD_WIDTH";
import { Artwork } from "@ValenceTv/components/Artwork/Artwork";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { ProgressLine } from "@ValenceTv/components/ProgressLine/ProgressLine";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { HistoryCardProps } from "@ValenceTv/components/HistoryCard/HistoryCard.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const SHADOW_REACH = 12;

const styles = StyleSheet.create({
  picture: {
    borderRadius: tokens.radii.lg,
    overflow: "hidden",
    backgroundColor: tokens.colours.raised,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    marginTop: tokens.space.sm,
    color: tokens.colours.text,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
  },
  when: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small - 4,
    ...lineOnAndroid(tokens.type.small - 4),
  },
});

/**
 * A film or a programme this viewer lately watched, as a wide card: the picture of what they watched
 * last — the episode's own still, or the film's backdrop — what it was, the episode where it is a
 * programme, and when, with that it was finished where it was or how far they got where they
 * stopped part way.
 *
 * @param watched - The title, and its latest viewing.
 * @param width - How wide to draw it.
 * @param watchedFraction - How far through what was watched last this viewer is, where they stopped
 *   part way.
 * @param onPress - Told it was chosen.
 * @param onFocus - Told the remote has come to rest on it.
 */
const HistoryCard = ({
  watched,
  width = HISTORY_CARD_WIDTH,
  watchedFraction,
  onPress,
  onFocus,
}: HistoryCardProps) => {
  const { latest } = watched;
  const height = Math.round((width * 9) / 16);
  const what = latest.seriesTitle ?? latest.title ?? t("common.something");
  const when = [
    latest.seriesTitle === null ? null : latest.title,
    describeWhen(new Date(latest.lastWatchedAt), new Date()),
    latest.isFinished ? t("common.finished") : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");

  return (
    <Focusable
      label={`${what}, ${when}`}
      shadow={{ height, cornerRadius: tokens.radii.lg, reach: SHADOW_REACH }}
      scale={1.06}
      onFocus={() => {
        onFocus(watched);
      }}
      onPress={() => {
        onPress(watched);
      }}
    >
      <View style={{ width }}>
        <View style={[styles.picture, { width, height }]}>
          <Artwork
            path={artworkUrl(latest.mediaItemId, "backdrop", { size: "medium" })}
            style={StyleSheet.absoluteFill}
          />

          {watchedFraction === undefined ? null : <ProgressLine fraction={watchedFraction} />}
        </View>

        <Text numberOfLines={1} style={styles.title}>
          {what}
        </Text>
        <Text numberOfLines={1} style={styles.when}>
          {when}
        </Text>
      </View>
    </Focusable>
  );
};

HistoryCard.displayName = "HistoryCard";

export { HistoryCard };
