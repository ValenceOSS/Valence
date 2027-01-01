import { nameOfAskerFor } from "@ValenceClient/requests/nameOfAskerFor";
import { useMe } from "@ValenceClient/requests/useMe";
import { StyleSheet, Text, View } from "react-native";
import { describeCalendarEntry } from "@ValenceClient/calendar/describeCalendarEntry";
import { describeCalendarState } from "@ValenceClient/calendar/describeCalendarState";
import { backdropOfCalendarEntry } from "@ValenceClient/calendar/backdropOfCalendarEntry";
import { CALENDAR_PICTURE } from "@ValenceTv/screens/Account/components/CalendarCard/CALENDAR_PICTURE";
import { Artwork } from "@ValenceTv/components/Artwork/Artwork";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { joinFacts } from "@ValenceTv/library/joinFacts";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { CalendarCardProps } from "@ValenceTv/screens/Account/components/CalendarCard/CalendarCard.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const SHADOW_REACH = 12;

/**
 * One thing released on the release calendar, as a wide card: a still from the episode, or the
 * title's backdrop, with its name, which episode or which release it is, and where it has got to,
 * with whoever asked for it.
 *
 * @param entry - What is released.
 * @param onFocus - Told the remote has come to rest on it.
 * @param onPress - Told when it is chosen, to open its page.
 */
const CalendarCard = ({ entry, onFocus, onPress }: CalendarCardProps) => {
  const me = useMe();
  const what = describeCalendarEntry(entry);
  const where = joinFacts([
    describeCalendarState(entry.state).label,
    entry.requestedBy === null ? undefined : nameOfAskerFor(entry.requestedBy, me),
  ]);
  const picture = entry.episode?.stillUrl ?? backdropOfCalendarEntry(entry, "medium");

  return (
    <Focusable
      label={joinFacts([entry.title, what, where])}
      shadow={{
        height: CALENDAR_PICTURE.height,
        cornerRadius: tokens.radii.lg,
        reach: SHADOW_REACH,
      }}
      scale={1.06}
      onFocus={() => {
        onFocus(entry);
      }}
      onPress={() => {
        onPress(entry);
      }}
    >
      <View style={{ width: CALENDAR_PICTURE.width }}>
        <View style={[styles.picture, CALENDAR_PICTURE]}>
          <Artwork path={picture} style={StyleSheet.absoluteFill} />
        </View>

        <Text numberOfLines={1} style={styles.title}>
          {entry.title}
        </Text>
        <Text numberOfLines={1} style={styles.what}>
          {what}
        </Text>
        <Text numberOfLines={1} style={styles.where}>
          {where}
        </Text>
      </View>
    </Focusable>
  );
};

CalendarCard.displayName = "CalendarCard";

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
  what: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.small - 4,
    ...lineOnAndroid(tokens.type.small - 4),
  },
  where: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small - 4,
    ...lineOnAndroid(tokens.type.small - 4),
  },
});

export { CalendarCard };
