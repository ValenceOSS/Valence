import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ACarriedMark } from "@ValenceMobile/components/ACarriedMark/ACarriedMark";
import { UNDER_THE_STATUS_BAR } from "@ValenceMobile/components/Screen/UNDER_THE_STATUS_BAR";
import { useKeyboardIsUp } from "@ValenceMobile/hooks/useKeyboardIsUp";
import { MARK_AT_THE_TOP_HIGH } from "@ValenceMobile/components/AMarkAtTheTop/MARK_AT_THE_TOP_HIGH";

const MAKES_ROOM = { duration: 200 };

const styles = StyleSheet.create({
  top: { alignItems: "center", left: 0, position: "absolute", right: 0 },
});

/**
 * Valence's mark over the top of a step of choosing who is watching, in the same place on every
 * one, so the mark carried in from the way in lands there and stays put from one to the next. It
 * fades while the keyboard is up, as the page rises under it to keep a field in sight, though not
 * for a keyboard it arrives to, which is the last screen's on its way down.
 */
const AMarkAtTheTop = () => {
  const room = useSafeAreaInsets();
  const isKeyboardUp = useKeyboardIsUp();
  const [wasUp] = useState(isKeyboardUp);
  const [hasItMoved, setHasItMoved] = useState(false);
  const shows = useSharedValue(1);
  const isOutOfTheWay = hasItMoved && isKeyboardUp;

  if (!hasItMoved && isKeyboardUp !== wasUp) {
    setHasItMoved(true);
  }

  useEffect(() => {
    shows.set(withTiming(isOutOfTheWay ? 0 : 1, MAKES_ROOM));
  }, [isOutOfTheWay, shows]);

  const makingRoom = useAnimatedStyle(() => ({ opacity: shows.get() }));

  return (
    <Animated.View
      style={[styles.top, { top: room.top + UNDER_THE_STATUS_BAR }, makingRoom]}
      pointerEvents="none"
    >
      <ACarriedMark high={MARK_AT_THE_TOP_HIGH} />
    </Animated.View>
  );
};

AMarkAtTheTop.displayName = "AMarkAtTheTop";

export { AMarkAtTheTop };
