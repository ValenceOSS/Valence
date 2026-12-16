import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ADotField } from '@ValenceMobile/components/ADotField/ADotField';
import { theColours } from '@ValenceMobile/theme/theColours';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { usePrefersStillness } from '@ValenceNative/motion/usePrefersStillness';
import { withAlpha } from '@ValenceCore/functions/withAlpha';
import type { AGlowProps } from './AGlow.types';

const DOTS_HIGH = 320;

const DOTS_FADE = 200;

const DIM_AT_FIRST = 0.35;

const COMES_UP_OVER = 1600;

/**
 * The light behind the top of a profile, in the profile's own colour: a glow falling from the top
 * corner and a softer one across from it, a field of fine dots around the picture fading out as it
 * goes down, and all of it giving way to the page beneath. It comes up from dim when the profile is
 * opened, and again whenever it is told to, as a new face is saved. Each layer is drawn afresh
 * when the theme or colour changes, as a drawn background left in place keeps its old pattern too.
 *
 * @param colour - The profile's colour.
 * @param high - How tall it is.
 * @param lit - Changed to bring it up from dim again.
 * @param startsLit - Whether it is already up when it is first drawn, for a copy drawn afresh on
 *   each page of a card that was lit when the card opened.
 */
const AGlow = ({ colour, high, lit, startsLit = false }: AGlowProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const isStill = usePrefersStillness();
  const glow = useSharedValue(isStill || startsLit ? 1 : DIM_AT_FIRST);
  const litFirst = useRef(lit);
  const strong = isDark ? 0.95 : 0.6;
  const soft = isDark ? 0.5 : 0.3;

  useEffect(() => {
    if (isStill) {
      glow.set(1);

      return;
    }

    if (startsLit && lit === litFirst.current) {
      return;
    }

    glow.set(DIM_AT_FIRST);
    glow.set(withTiming(1, { duration: COMES_UP_OVER, easing: Easing.out(Easing.cubic) }));
  }, [glow, isStill, lit, startsLit]);

  const comingUp = useAnimatedStyle(() => ({ opacity: glow.get() }));

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: high }]}>
      <Animated.View
        key={`${colour}-${isDark ? 'dark' : 'light'}`}
        style={[
          StyleSheet.absoluteFill,
          comingUp,
          {
            experimental_backgroundImage: `radial-gradient(circle at 82% 0%, ${withAlpha(colour, strong)} 0%, ${withAlpha(colour, soft)} 32%, ${withAlpha(colour, 0)} 70%), radial-gradient(circle at 8% 30%, ${withAlpha(colour, soft * 0.5)} 0%, ${withAlpha(colour, 0)} 55%)`,
          },
        ]}
      />

      <ADotField high={DOTS_HIGH} fadesOver={DOTS_FADE} />

      <View
        key={colours.surface}
        style={[
          StyleSheet.absoluteFill,
          {
            experimental_backgroundImage: `linear-gradient(to bottom, ${withAlpha(colours.surface, 0)} 45%, ${withAlpha(colours.surface, 0.6)} 75%, ${colours.surface} 100%)`,
          },
        ]}
      />
    </View>
  );
};

AGlow.displayName = 'AGlow';

export { AGlow };
