import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import type { FlightProps } from "@ValenceTv/components/Flight/Flight.types";

const FLIES_MS = 450;

const GIVES_UP_MS = 1500;

const LOOK_GOES_FROM = 0.4;

const LOOK_ARRIVES_BY = 0.6;

/**
 * Something flying from where it was to where it belongs on the next screen, as the web and the
 * desktop app move somebody's face and Valence's mark between the screens of the way in: from the
 * row of faces onto the PIN screen, and from there, once they are in, up into the bar. It is drawn
 * over everything, at the size and place it
 * starts from, and moved and grown or shrunk into the place it is going on the native driver, so it
 * never waits on JavaScript mid-flight. Where it is going is not known until the next screen has
 * been laid out, so it waits where it is until then — and gives up after a moment where nowhere is
 * ever said, rather than hang over the screen.
 *
 * @param from - Where it starts.
 * @param to - Where it lands, once that is known.
 * @param onLanded - Told when it has arrived, so what is waiting there can show itself.
 * @param landsAs - How it looks where it lands, drawn at the size it is given, its size there before
 *   focus lifts it by the lift given. It fades in over the flight as the look it set off with fades
 *   out, the one a little behind the other so the picture never dims, and nothing changes as it is
 *   swapped for what was waiting.
 * @param children - What flies, drawn at the size it starts from.
 */
const Flight = ({ from, to, onLanded, landsAs, children }: FlightProps) => {
  const [flown] = useState(() => new Animated.Value(0));
  const isStill = useKeepsStill();

  useEffect(() => {
    if (isStill) {
      onLanded();

      return;
    }

    if (to === null) {
      const givingUp = setTimeout(onLanded, GIVES_UP_MS);

      return () => {
        clearTimeout(givingUp);
      };
    }

    Animated.timing(flown, {
      toValue: 1,
      duration: FLIES_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      onLanded();
    });
  }, [to, flown, isStill, onLanded]);

  const across = to === null ? 0 : to.x + to.width / 2 - (from.x + from.width / 2);
  const down = to === null ? 0 : to.y + to.height / 2 - (from.y + from.height / 2);
  const grows = to === null ? 1 : to.width / from.width;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.flying,
        {
          left: from.x,
          top: from.y,
          transform: [
            { translateX: flown.interpolate({ inputRange: [0, 1], outputRange: [0, across] }) },
            { translateY: flown.interpolate({ inputRange: [0, 1], outputRange: [0, down] }) },
            { scale: flown.interpolate({ inputRange: [0, 1], outputRange: [1, grows] }) },
          ],
        },
      ]}
    >
      {landsAs === undefined ? (
        children
      ) : (
        <Animated.View
          style={{
            opacity: flown.interpolate({
              inputRange: [0, LOOK_GOES_FROM, 1],
              outputRange: [1, 1, 0],
            }),
          }}
        >
          {children}
        </Animated.View>
      )}
      {to === null || landsAs === undefined ? null : (
        <Animated.View
          style={[
            styles.landing,
            {
              width: to.width / landsAs.lift,
              height: to.height / landsAs.lift,
              left: (from.width - to.width / landsAs.lift) / 2,
              top: (from.height - to.height / landsAs.lift) / 2,
              opacity: flown.interpolate({
                inputRange: [0, LOOK_ARRIVES_BY, 1],
                outputRange: [0, 1, 1],
              }),
              transform: [{ scale: (from.width * landsAs.lift) / to.width }],
            },
          ]}
        >
          {landsAs.look(to.width / landsAs.lift)}
        </Animated.View>
      )}
    </Animated.View>
  );
};

Flight.displayName = "Flight";

const styles = StyleSheet.create({
  flying: { position: "absolute" },
  landing: { position: "absolute" },
});

export { Flight };
