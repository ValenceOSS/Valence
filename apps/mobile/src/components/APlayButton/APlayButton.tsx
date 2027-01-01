import { ChevronDown, RotateCcw, Shuffle } from "@keyline-icons/react-native";
import { Play } from "@keyline-icons/react-native/fill";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import { WIDEST_BUTTON } from "@ValenceMobile/theme/WIDEST_BUTTON";
import type { APlayButtonProps } from "@ValenceMobile/components/APlayButton/APlayButton.types";
import { t } from "@ValenceI18n/t";

const TALL = 52;

const CORNER = 18;

const JOIN = 4;

const TRACK = 40;

const ON_ARTWORK = "#ffffff";

const INK_ON_ARTWORK = "#000000";

const styles = StyleSheet.create({
  again: {
    alignItems: "center",
    borderBottomLeftRadius: JOIN,
    borderCurve: "continuous",
    borderBottomRightRadius: CORNER,
    borderTopLeftRadius: JOIN,
    borderTopRightRadius: CORNER,
    height: TALL,
    justifyContent: "center",
    width: TALL + 4,
  },
  button: {
    alignItems: "center",
    alignSelf: "stretch",
    borderCurve: "continuous",
    borderRadius: CORNER,
    flexDirection: "row",
    gap: 10,
    height: TALL,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  joined: { borderBottomRightRadius: JOIN, borderTopRightRadius: JOIN },
  main: { flex: 1 },
  said: { includeFontPadding: false, fontFamily: FONTS.sans.bold, fontSize: 17 },
  split: { flexDirection: "row", gap: 3 },
  fromTheLeft: { alignSelf: "flex-start" },
  widest: { alignSelf: "center", maxWidth: WIDEST_BUTTON / DRAWN_LARGER, width: "100%" },
  track: { borderRadius: 2, height: 4, overflow: "hidden", width: TRACK },
  watched: { height: "100%" },
});

/**
 * The way to watch what a card is about, as one wide button in the page's own ink, its corners
 * rounded as the phone's own are: a play mark and what pressing it does, and, where somebody has
 * started it, a short bar of how far they got. Where it carries on from part way, a second short
 * segment joined to its end, lit faintly as the round buttons beneath are, starts it again from the
 * beginning, as a split button does, and for a programme a further segment after it shuffles its
 * episodes, only the last segment rounded at the end.
 *
 * The same button does a card's main thing where that is not watching, such as asking for a film,
 * with its own mark in place of the play mark; while what it started is going it holds a spinner
 * and cannot be pressed again. It can also only say how something is going, such as a requested
 * film downloading, with the bar showing how far it has got and the segment beside it doing
 * whatever else there is to do, such as cancelling it. On a tablet it stops short of a
 * phone-width, in the middle, rather than stretching across a page as wide as the screen.
 *
 * @param says - What pressing it does.
 * @param onPress - Told it was pressed, or nothing where it only says something, or where a menu
 *   around it opens instead, when it is only drawn.
 * @param icon - The mark beside what it says, where it is not the play mark.
 * @param isBusy - Whether what it started is still going.
 * @param isDisabled - Whether it can be pressed at all.
 * @param dropsAMenu - Whether a menu around it drops from it, which a chevron says.
 * @param watched - How much of it has been watched, or of whatever it says is going, from nothing
 *   to all of it, where any has.
 * @param onStartAgain - Told to play it from the beginning, where it would otherwise carry on.
 * @param onShuffle - Told to play the programme's episodes in a random order, where it is one.
 * @param aside - What the segment joined to its end does, where it is not starting again.
 * @param isOnArtwork - Whether it sits over a picture rather than the page, where it is drawn white
 *   whatever the page's own ink, with its segment in a faint glass of white.
 * @param isFromTheLeft - Whether, kept narrower on a tablet, it sits at the left, under words set
 *   from the left, rather than in the middle.
 */
const APlayButton = ({
  says,
  onPress,
  icon = Play,
  isBusy = false,
  isDisabled = false,
  dropsAMenu = false,
  watched = null,
  onStartAgain,
  onShuffle,
  aside: given,
  isOnArtwork = false,
  isFromTheLeft = false,
}: APlayButtonProps) => {
  const colours = useTheColours();
  const fill = isOnArtwork ? ON_ARTWORK : colours.accent;
  const ink = isOnArtwork ? INK_ON_ARTWORK : colours.accentContrast;
  const asideInk = isOnArtwork ? ON_ARTWORK : colours.text;
  const aside =
    given ??
    (onStartAgain === undefined
      ? undefined
      : { icon: RotateCcw, label: t("common.startAgain"), onPress: onStartAgain });
  const asides = [
    ...(aside === undefined ? [] : [aside]),
    ...(onShuffle === undefined
      ? []
      : [{ icon: Shuffle, label: t("common.shuffleEpisodes"), onPress: onShuffle }]),
  ];
  const play = (
    <Button
      tone="bare"
      label={says}
      isDisabled={isDisabled || isBusy}
      {...(onPress === undefined ? { isOnlyDrawn: true } : { onPress })}
    >
      <View style={[styles.button, asides.length > 0 && styles.joined, { backgroundColor: fill }]}>
        {isBusy ? (
          <ASpinner colour={ink} />
        ) : (
          <>
            <Icon of={icon} size={18} colour={ink} />
            <Text numberOfLines={1} style={[styles.said, { color: ink }]}>
              {says}
            </Text>
            {dropsAMenu ? <Icon of={ChevronDown} size={16} colour={ink} /> : null}
          </>
        )}
        {watched === null ? null : (
          <View style={[styles.track, { backgroundColor: withAlpha(ink, 0.2) }]}>
            <View
              style={[
                styles.watched,
                {
                  backgroundColor: ink,
                  width: `${(Math.min(Math.max(watched, 0), 1) * 100).toString()}%`,
                },
              ]}
            />
          </View>
        )}
      </View>
    </Button>
  );

  const drawn =
    asides.length === 0 ? (
      play
    ) : (
      <View style={styles.split}>
        <View style={styles.main}>{play}</View>
        {asides.map((each, at) => (
          <Button key={each.label} tone="bare" label={each.label} onPress={each.onPress}>
            <View
              style={[
                styles.again,
                at < asides.length - 1 && styles.joined,
                { backgroundColor: withAlpha(asideInk, isOnArtwork ? 0.22 : 0.12) },
              ]}
            >
              <Icon of={each.icon} size={20} colour={asideInk} />
            </View>
          </Button>
        ))}
      </View>
    );

  return DRAWN_LARGER === 1 ? (
    drawn
  ) : (
    <View style={[styles.widest, isFromTheLeft && styles.fromTheLeft]}>{drawn}</View>
  );
};

APlayButton.displayName = "APlayButton";

export { APlayButton };
