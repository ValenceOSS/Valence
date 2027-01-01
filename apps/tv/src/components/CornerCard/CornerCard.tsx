import { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import { BANNER_CARD } from "@ValenceTv/theme/BANNER_CARD";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { UNDER_THE_BAR } from "@ValenceTv/theme/UNDER_THE_BAR";
import type { CornerCardProps } from "@ValenceTv/components/CornerCard/CornerCard.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const FADES_MS = 500;

const STAYS_MS = 8000;

const HIGH = 64;

const TITLE_LINE = tokens.type.heading * 1.2;

/**
 * A short line on a dark card in the top right corner, level with the player's title or just below
 * the bar, clear of what is playing in its corner: fading in, staying long enough to be read from
 * across the room, and fading away. It is drawn as the arrival banner is, so it reads as a card over
 * the black above a film as well as over a bright picture. A television's browser, which keeps
 * still, shows it and takes it away without the fades.
 *
 * @param icon - What it is about, drawn before the words.
 * @param says - The words.
 * @param isUnderTheBar - Whether it sits just below the bar rather than level with the player's
 *   title.
 */
const CornerCard = ({ icon, says, isUnderTheBar = false }: CornerCardProps) => {
  const isStill = useKeepsStill();
  const [shown] = useState(() => new Animated.Value(isStill ? 1 : 0));
  const [isGone, setIsGone] = useState(false);

  useEffect(() => {
    if (isStill) {
      const gone = setTimeout(() => {
        setIsGone(true);
      }, STAYS_MS);

      return () => {
        clearTimeout(gone);
      };
    }

    const showing = Animated.sequence([
      Animated.timing(shown, { toValue: 1, duration: FADES_MS, useNativeDriver: true }),
      Animated.delay(STAYS_MS),
      Animated.timing(shown, { toValue: 0, duration: FADES_MS, useNativeDriver: true }),
    ]);

    showing.start(({ finished }) => {
      if (finished) {
        setIsGone(true);
      }
    });

    return () => {
      showing.stop();
    };
  }, [isStill, shown]);

  if (isGone) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.corner,
        isUnderTheBar && styles.underTheBar,
        {
          opacity: shown,
          transform: [
            { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) },
          ],
        },
      ]}
      pointerEvents="none"
    >
      <View style={styles.card}>
        <Icon of={icon} size={30} colour={tokens.colours.text} />
        <Text style={styles.said} numberOfLines={1}>
          {says}
        </Text>
      </View>
    </Animated.View>
  );
};

CornerCard.displayName = "CornerCard";

const styles = StyleSheet.create({
  corner: {
    position: "absolute",
    top: tokens.space.xl + TITLE_LINE / 2 - HIGH / 2,
    right: tokens.space.edge,
    maxWidth: 720,
  },
  underTheBar: { top: UNDER_THE_BAR },
  card: {
    height: HIGH,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.sm,
    paddingHorizontal: tokens.space.md,
    ...BANNER_CARD,
  },
  said: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
    flexShrink: 1,
  },
});

export { CornerCard };
