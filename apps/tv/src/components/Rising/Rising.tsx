import { useEffect, useState } from "react";
import { Animated } from "react-native";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import type { RisingProps } from "@ValenceTv/components/Rising/Rising.types";

const RISES_BY = 18;

const ONE_AFTER_ANOTHER_MS = 60;

const FADES_OVER_MS = 180;

const STARTS_AT = 0.02;

const SPRING = { stiffness: 320, damping: 34, mass: 0.9 };

/**
 * Something on the way in fading and rising into place as it arrives, in its turn after whatever
 * came before it, on the spring the phone's way in arrives on.
 *
 * It starts all but invisible rather than invisible, since a television will not put the remote on
 * something it cannot see, and what arrives first is often where the remote starts. Somebody who
 * has asked for less motion sees it fade in where it belongs instead, and something already in
 * place is simply there.
 *
 * @param children - What arrives.
 * @param turn - How many things arrive before it.
 * @param after - How long to wait before the first thing arrives, in milliseconds.
 * @param isArrived - Whether it is already in place and should not arrive at all.
 * @param stretches - Whether it takes the full width of a column that centres everything else.
 */
const Rising = ({
  children,
  turn = 0,
  after = 0,
  isArrived = false,
  stretches = false,
}: RisingProps) => {
  const isStill = useKeepsStill();
  const [arriving] = useState(() => new Animated.Value(isArrived ? 1 : STARTS_AT));

  useEffect(() => {
    if (isArrived) {
      arriving.setValue(1);

      return undefined;
    }

    const delay = after + turn * ONE_AFTER_ANOTHER_MS;
    const rising = isStill
      ? Animated.timing(arriving, {
          toValue: 1,
          duration: FADES_OVER_MS,
          delay,
          useNativeDriver: true,
        })
      : Animated.spring(arriving, { toValue: 1, ...SPRING, delay, useNativeDriver: true });

    rising.start();

    return () => {
      rising.stop();
    };
  }, [arriving, turn, after, isArrived, isStill]);

  return (
    <Animated.View
      style={{
        ...(stretches ? { alignSelf: "stretch" } : {}),
        opacity: arriving.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
          extrapolate: "clamp",
        }),
        transform: [
          {
            translateY: arriving.interpolate({
              inputRange: [STARTS_AT, 1],
              outputRange: [isStill ? 0 : RISES_BY, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
};

Rising.displayName = "Rising";

export { Rising };
