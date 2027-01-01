import { StyleSheet, Text, View } from "react-native";
import { MusicNote } from "@keyline-icons/react-native";
import { CastPortrait } from "@ValenceTv/components/CastRow/components/CastPortrait/CastPortrait";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { OnScreenStripProps } from "@ValenceTv/screens/Player/components/OnScreenStrip/OnScreenStrip.types";

const AT_MOST = 5;

const FACE = { width: 80, height: 120 };

/**
 * Who is in the scene a film was paused on and which song was playing, above the bar. It is only to
 * be read, so the remote moves between the controls as it always does; the button beneath opens the
 * same people to choose from.
 *
 * @param now - Who and what is on at this moment.
 */
const OnScreenStrip = ({ now }: OnScreenStripProps) => (
  <View style={styles.strip} pointerEvents="none">
    {now.song === null ? null : (
      <View style={styles.one}>
        <View style={[styles.note, FACE]}>
          <Icon of={MusicNote} size={36} colour={tokens.colours.text} />
        </View>
        <View style={styles.said}>
          <Text numberOfLines={2} style={styles.name}>
            {now.song.title}
          </Text>
          <Text numberOfLines={1} style={styles.role}>
            {now.song.artist}
          </Text>
        </View>
      </View>
    )}

    {now.people.slice(0, now.song === null ? AT_MOST : AT_MOST - 1).map((person) => (
      <View key={person.personId} style={styles.one}>
        <CastPortrait imageUrl={person.imageUrl} size={FACE} />
        <View style={styles.said}>
          <Text numberOfLines={2} style={styles.name}>
            {person.name}
          </Text>
          <Text numberOfLines={1} style={styles.role}>
            {person.role}
          </Text>
        </View>
      </View>
    ))}
  </View>
);

OnScreenStrip.displayName = "OnScreenStrip";

const styles = StyleSheet.create({
  strip: { flexDirection: "row", gap: tokens.space.lg },
  one: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: tokens.space.sm },
  note: {
    alignItems: "center",
    backgroundColor: tokens.colours.raised,
    borderRadius: tokens.radii.lg,
    justifyContent: "center",
  },
  said: { flexShrink: 1, maxWidth: 220 },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
  },
  role: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
});

export { OnScreenStrip };
