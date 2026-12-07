import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AFadedEdge } from '@ValenceMobile/components/AFadedEdge/AFadedEdge';
import { theColours } from '@ValenceMobile/theme/theColours';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { usePrefersStillness } from '@ValenceNative/motion/usePrefersStillness';
import { withAlpha } from '@ValenceCore/functions/withAlpha';
import type { AGlowProps } from './AGlow.types';

const DOTS_HIGH = 320;

const DOTS_FADE = 200;

const DIM_AT_FIRST = 0.35;

const COMES_UP_OVER = 1600;

const styles = StyleSheet.create({
  dots: {
    experimental_backgroundRepeat: 'repeat',
    experimental_backgroundSize: '6px 6px',
    height: DOTS_HIGH,
  },
  dotsHolder: { left: 0, position: 'absolute', right: 0, top: 0 },
});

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
 */
const AGlow = ({ colour, high, lit }: AGlowProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const isStill = usePrefersStillness();
  const glow = useSharedValue(isStill ? 1 : DIM_AT_FIRST);
  const strong = isDark ? 0.95 : 0.6;
  const soft = isDark ? 0.5 : 0.3;
  const dot = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(0, 0, 0, 0.12)';

  useEffect(() => {
    if (isStill) {
      glow.set(1);

      return;
    }

    glow.set(DIM_AT_FIRST);
    glow.set(withTiming(1, { duration: COMES_UP_OVER, easing: Easing.out(Easing.cubic) }));
  }, [glow, isStill, lit]);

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

      <View key={isDark ? 'dark' : 'light'} style={styles.dotsHolder}>
        <AFadedEdge leading={0} trailing={DOTS_FADE} isUpright>
          <View
            style={[
              styles.dots,
              {
                experimental_backgroundImage: `radial-gradient(circle, ${dot} 0.8px, transparent 1.3px)`,
              },
            ]}
          />
        </AFadedEdge>
      </View>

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
