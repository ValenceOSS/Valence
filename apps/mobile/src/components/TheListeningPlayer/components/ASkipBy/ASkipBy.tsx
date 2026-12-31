import { RotateCcw, RotateCw } from "@keyline-icons/react-native";
import { StyleSheet, Text, View } from "react-native";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ASkipByProps } from "@ValenceMobile/components/TheListeningPlayer/components/ASkipBy/ASkipBy.types";

const SIDE = 38;

const styles = StyleSheet.create({
  middle: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  number: {
    fontFamily: FONTS.sans.semibold,
    fontSize: 11,
    fontVariant: ["tabular-nums"],
    paddingTop: 2,
  },
  whole: { alignItems: "center", height: SIDE, justifyContent: "center", width: SIDE },
});

/**
 * The mark of a button that skips back or on by so many seconds: a circling arrow turning the way
 * it goes, with how many seconds written inside it, so it is never taken for a skip to another
 * chapter.
 *
 * @param seconds - How far it skips.
 * @param isBack - Whether it skips back rather than on.
 */
const ASkipBy = ({ seconds, isBack }: ASkipByProps) => {
  const colours = useTheColours();

  return (
    <View style={styles.whole}>
      <Icon of={isBack ? RotateCcw : RotateCw} size={SIDE} colour={colours.text} />
      <View style={styles.middle}>
        <Text style={[styles.number, { color: colours.text }]}>{seconds.toString()}</Text>
      </View>
    </View>
  );
};

ASkipBy.displayName = "ASkipBy";

export { ASkipBy };
