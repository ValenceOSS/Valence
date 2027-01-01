import { useEffect, useState } from "react";
import { Animated, Platform, StyleSheet } from "react-native";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import { tokens } from "@ValenceTv/theme/tokens";
import type { CardRingProps } from "@ValenceTv/components/CardRing/CardRing.types";

const GAP = 4;

const OUTSIDE = GAP + tokens.FOCUS_RING;

const FADES_OVER_MS = 200;

/**
 * A white ring a little way outside a card's picture while the remote is on it, on Android TV, where
 * growing and casting a shadow on a dark page do not say clearly enough which card is chosen. An
 * Apple TV shows a chosen card by lifting it, and a television's browser draws a ring of its own.
 *
 * @param isShown - Whether the remote is on the card.
 * @param height - How tall the card's picture is, from the top of the card.
 * @param cornerRadius - How rounded that picture is.
 */
const CardRing = ({ isShown, height, cornerRadius }: CardRingProps) => {
  const isStill = useKeepsStill();
  const [shown] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const fading = Animated.timing(shown, {
      toValue: isShown ? 1 : 0,
      duration: isStill ? 0 : FADES_OVER_MS,
      useNativeDriver: true,
    });

    fading.start();

    return () => {
      fading.stop();
    };
  }, [isShown, isStill, shown]);

  return Platform.OS === "android" ? (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        { height: height + OUTSIDE * 2, borderRadius: cornerRadius + OUTSIDE, opacity: shown },
      ]}
    />
  ) : null;
};

CardRing.displayName = "CardRing";

const styles = StyleSheet.create({
  ring: {
    position: "absolute",
    top: -OUTSIDE,
    left: -OUTSIDE,
    right: -OUTSIDE,
    borderWidth: tokens.FOCUS_RING,
    borderColor: tokens.colours.text,
  },
});

export { CardRing };
