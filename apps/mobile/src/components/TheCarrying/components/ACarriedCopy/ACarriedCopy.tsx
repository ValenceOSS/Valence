import { memo, useLayoutEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import { howItIsCarried } from "@ValenceMobile/carrying/howItIsCarried";
import { whereIs } from "@ValenceMobile/carrying/whereIs";
import { CARRIED_SCALE } from "@ValenceMobile/carrying/CARRIED_SCALE";
import { SWEEPING } from "@ValenceMobile/carrying/SWEEPING";
import type { ARectOnScreen } from "@ValenceMobile/carrying/makeTheCarried.types";
import type { ACarriedCopyProps } from "@ValenceMobile/components/TheCarrying/components/ACarriedCopy/ACarriedCopy.types";

const LIFTS_BY = 18;

const LIFTS_TO = 1.06;

const LIFTS_AFTER = 250;

const PARKED = -10000;

const GLIDING = { stiffness: 300, damping: 2 * Math.sqrt(300), mass: 1 };

const ADDING = { duration: 240 };

const AT_ONCE = { duration: 0 };

const STILL = { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };

const MOVES_BY = 0.5;

const NOWHERE = -1;

const styles = StyleSheet.create({
  copy: { position: "absolute" },
  parked: { left: PARKED, opacity: 0, top: 0 },
  whole: { flex: 1 },
});

/**
 * Whether two spots are close enough to count as the same, or a place has moved too little since
 * it was last read to be worth following.
 *
 * @param one - One spot.
 * @param other - The other, or nothing.
 * @returns Whether they are the same.
 */
const isAbout = (one: ARectOnScreen, other: ARectOnScreen | null): boolean => {
  "worklet";

  return (
    other !== null &&
    Math.abs(one.x - other.x) <= MOVES_BY &&
    Math.abs(one.y - other.y) <= MOVES_BY &&
    Math.abs(one.width - other.width) <= MOVES_BY &&
    Math.abs(one.height - other.height) <= MOVES_BY
  );
};

/**
 * Where a face waits while nothing has taken it yet: lifted a little above where it is, and grown.
 *
 * @param at - Where it is.
 * @returns Where it waits.
 */
const liftedFrom = (at: ARectOnScreen): ARectOnScreen => {
  "worklet";

  return {
    x: at.x - (at.width * (LIFTS_TO - 1)) / 2,
    y: at.y - (at.height * (LIFTS_TO - 1)) / 2 - LIFTS_BY,
    width: at.width * LIFTS_TO,
    height: at.height * LIFTS_TO,
  };
};

/**
 * One thing in the layer things are carried in, drawn as its place draws it.
 *
 * While its place shows it, it waits hidden off the screen at the size it draws at, its pictures
 * already drawn, so that lifting it shows it at once, and nothing of the way it last flew is left
 * on it to show for a moment when it is next lifted. Lifted, it is shown exactly where its place
 * was, and springs on the thread that draws towards where it is headed, read again each frame it
 * flies so it follows a place still moving into position. Its springs are the ones it already has:
 * heading somewhere else partway, as when somebody goes back before it has landed, turns it round
 * from where it is at the speed it is going, as the system turns round an app closed while it
 * opens. They settle without overshooting, and it is handed back as soon as it has come to rest on
 * its place. Valence's mark glides a little more gently than a face; a face lifts a little once
 * nothing has taken it for a moment, so one the next screen takes at once goes straight there;
 * somebody who has asked for less motion sees it go straight there. One nobody takes fades away.
 *
 * @param tag - What it is.
 * @param flight - Its way, while it is carried.
 * @param landsOn - The place it is flying to, which it says it has arrived at.
 * @param draws - Draws it.
 * @param to - The place it is going to, once there is one.
 * @param adds - What the place it is going to shows over it, to fade in on the way.
 * @param layer - The layer it is drawn in.
 * @param isStill - Whether somebody has asked for less motion.
 */
const OneCarriedCopy = ({
  tag,
  flight,
  landsOn,
  draws,
  to,
  adds,
  layer,
  isStill,
}: ACarriedCopyProps) => {
  const how = howItIsCarried(tag);
  const flying = useSharedValue(NOWHERE);
  const base = useSharedValue<ARectOnScreen>({ x: 0, y: 0, width: 1, height: 1 });
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const wide = useSharedValue(1);
  const high = useSharedValue(1);
  const aim = useSharedValue<{ at: ARectOnScreen; place: number } | null>(null);
  const lastAt = useSharedValue<ARectOnScreen | null>(null);
  const told = useSharedValue("");
  const fade = useSharedValue(1);
  const adding = useSharedValue(0);
  const id = flight?.id ?? NOWHERE;
  const from = flight?.from ?? null;
  const isLetGo = flight?.isLetGo ?? false;
  const hasAdds = adds !== null;

  const arrived = (number: number, place: number) => {
    THE_CARRIED.arrived(number, place);
  };

  const watching = useFrameCallback(() => {
    const headed = aim.get();
    const now = { x: x.get(), y: y.get(), width: wide.get(), height: high.get() };
    const was = lastAt.get();

    lastAt.set(now);

    if (headed === null || headed.place === NOWHERE) {
      return;
    }

    const said = `${flying.get()}:${headed.place}`;

    if (told.get() !== said && isAbout(now, headed.at) && isAbout(now, was)) {
      told.set(said);
      scheduleOnRN(arrived, flying.get(), headed.place);
    }
  }, false);

  useLayoutEffect(() => {
    watching.setActive(from !== null);
  }, [watching, from]);

  useAnimatedReaction(
    () => aim.get(),
    (headed, was) => {
      if (headed === null || headed === was) {
        return;
      }

      if (isStill) {
        x.set(headed.at.x);
        y.set(headed.at.y);
        wide.set(headed.at.width);
        high.set(headed.at.height);

        return;
      }

      const springs = how.glides ? GLIDING : SWEEPING;

      x.set(withSpring(headed.at.x, springs));
      y.set(withSpring(headed.at.y, springs));
      wide.set(withSpring(headed.at.width, springs));
      high.set(withSpring(headed.at.height, springs));
    },
  );

  useLayoutEffect(() => {
    if (from === null) {
      return undefined;
    }

    const seen = to === null ? null : whereIs(to, layer);

    scheduleOnUI(() => {
      "worklet";

      if (flying.get() !== id) {
        base.set(from);
        x.set(from.x);
        y.set(from.y);
        wide.set(from.width);
        high.set(from.height);
        lastAt.set(null);
        told.set("");
        fade.set(1);
        adding.set(0);
        flying.set(id);
      }

      const here = { x: x.get(), y: y.get(), width: wide.get(), height: high.get() };

      if (to === null || landsOn === null || seen === null) {
        aim.set({ at: here, place: NOWHERE });

        return;
      }

      if (hasAdds) {
        adding.set(withTiming(1, isStill ? AT_ONCE : ADDING));
      }

      aim.set({ at: seen, place: landsOn });
    });

    if (to === null) {
      if (!how.lifts || isStill) {
        return undefined;
      }

      const lifting = setTimeout(() => {
        scheduleOnUI(() => {
          "worklet";

          if (flying.get() === id) {
            aim.set({
              at: liftedFrom({ x: x.get(), y: y.get(), width: wide.get(), height: high.get() }),
              place: NOWHERE,
            });
          }
        });
      }, LIFTS_AFTER);

      return () => {
        clearTimeout(lifting);
      };
    }

    if (landsOn === null) {
      return undefined;
    }

    let last = seen;
    let frame = requestAnimationFrame(function follow() {
      const now = whereIs(to, layer);

      if (now !== null && !isAbout(now, last)) {
        last = now;
        aim.set({ at: now, place: landsOn });
      }

      frame = requestAnimationFrame(follow);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [
    id,
    from,
    to,
    landsOn,
    layer,
    how,
    isStill,
    hasAdds,
    flying,
    base,
    x,
    y,
    wide,
    high,
    aim,
    lastAt,
    told,
    fade,
    adding,
  ]);

  useLayoutEffect(() => {
    if (!isLetGo) {
      return;
    }

    const gone = (number: number) => {
      THE_CARRIED.gone(number);
    };

    scheduleOnUI(() => {
      "worklet";

      fade.set(
        withTiming(0, { duration: how.fadesOver }, (isFinished?: boolean) => {
          "worklet";

          if (isFinished === true) {
            scheduleOnRN(gone, id);
          }
        }),
      );
    });
  }, [isLetGo, id, how, fade]);

  useLayoutEffect(() => {
    if (from !== null) {
      return;
    }

    scheduleOnUI(() => {
      "worklet";

      flying.set(NOWHERE);
    });
  }, [from, flying]);

  const moving = useAnimatedStyle(() => {
    if (flying.get() === NOWHERE || globalThis._WORKLET !== true) {
      return STILL;
    }

    const set = base.get();

    return {
      opacity: fade.get(),
      transform: [
        { translateX: x.get() + wide.get() / 2 - (set.x + set.width / 2) },
        { translateY: y.get() + high.get() / 2 - (set.y + set.height / 2) },
        { scale: wide.get() / set.width },
      ],
    };
  });

  const stretched = useDerivedValue(() =>
    flying.get() === NOWHERE ? 1 : wide.get() / base.get().width,
  );

  const fadingIn = useAnimatedStyle(() => ({
    opacity: flying.get() === NOWHERE ? 0 : adding.get(),
  }));

  return (
    <View
      style={[
        styles.copy,
        from === null
          ? styles.parked
          : { left: from.x, top: from.y, width: from.width, height: from.height },
      ]}
    >
      <Animated.View style={[from === null ? null : styles.whole, moving]}>
        <CARRIED_SCALE.Provider value={stretched}>
          {draws()}
          {adds === null || from === null ? null : (
            <Animated.View style={[StyleSheet.absoluteFill, fadingIn]}>
              {adds(from.width)}
            </Animated.View>
          )}
        </CARRIED_SCALE.Provider>
      </Animated.View>
    </View>
  );
};

const ACarriedCopy = memo(OneCarriedCopy);

ACarriedCopy.displayName = "ACarriedCopy";

export { ACarriedCopy };
