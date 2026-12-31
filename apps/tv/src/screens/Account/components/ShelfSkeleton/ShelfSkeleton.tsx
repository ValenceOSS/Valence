import { useContext, useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import { ACCOUNT_LAYOUT } from "@ValenceTv/screens/Account/ACCOUNT_LAYOUT";
import { ShowsThePane } from "@ValenceTv/screens/Account/ShowsThePane";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ShelfSkeletonProps } from "@ValenceTv/screens/Account/components/ShelfSkeleton/ShelfSkeleton.types";

const CARDS = [0, 1, 2, 3, 4];
const BREATH_MS = 900;
const FAINTEST = 0.45;
const BLANK = tokens.colours.hover;

/**
 * A shelf of cards still to come, drawn as soft blank shapes the size of the cards it waits for,
 * breathing gently while its page is showing, unless the television asks for less motion, so a page
 * shows its shape at once while what is on it is read and built.
 *
 * @param width - How wide each card is.
 * @param height - How tall each card's picture is.
 * @param hasName - Whether the shelf has a name above it.
 */
const ShelfSkeleton = ({ width, height, hasName = false }: ShelfSkeletonProps) => {
  const [breath] = useState(() => new Animated.Value(1));
  const isShown = useContext(ShowsThePane);

  useEffect(() => {
    if (!isShown) {
      return undefined;
    }

    let loop: Animated.CompositeAnimation | null = null;
    let isGone = false;

    void AccessibilityInfo.isReduceMotionEnabled().then((isStill) => {
      if (isStill || isGone) {
        return;
      }

      const ease = Easing.inOut(Easing.quad);

      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(breath, {
            toValue: FAINTEST,
            duration: BREATH_MS,
            easing: ease,
            useNativeDriver: true,
          }),
          Animated.timing(breath, {
            toValue: 1,
            duration: BREATH_MS,
            easing: ease,
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    });

    return () => {
      isGone = true;
      loop?.stop();
    };
  }, [breath, isShown]);

  return (
    <Animated.View style={[styles.shelf, { opacity: breath }]}>
      {hasName ? <View style={styles.name} /> : null}

      <View style={styles.row}>
        {CARDS.map((card) => (
          <View key={card} style={[styles.card, { width }]}>
            <View style={[styles.picture, { height }]} />
            <View style={styles.title} />
            <View style={styles.line} />
          </View>
        ))}
      </View>
    </Animated.View>
  );
};

ShelfSkeleton.displayName = "ShelfSkeleton";

const styles = StyleSheet.create({
  shelf: { gap: tokens.space.xs },
  name: { width: 220, height: 30, borderRadius: 15, backgroundColor: BLANK },
  row: {
    flexDirection: "row",
    gap: tokens.space.md,
    overflow: "hidden",
    marginHorizontal: -ACCOUNT_LAYOUT.room,
    paddingHorizontal: ACCOUNT_LAYOUT.room,
    paddingVertical: tokens.space.md,
  },
  card: { gap: tokens.space.xs },
  picture: { borderRadius: tokens.radii.lg, backgroundColor: BLANK },
  title: { width: "70%", height: 22, borderRadius: 11, backgroundColor: BLANK },
  line: { width: "45%", height: 18, borderRadius: 9, backgroundColor: BLANK },
});

export { ShelfSkeleton };
