import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { AGlow } from '@ValenceMobile/components/AGlow/AGlow';
import { ARising } from '@ValenceMobile/components/ARising/ARising';
import { Button } from '@ValenceMobile/components/Button/Button';
import { SCREEN_EDGE } from '@ValenceMobile/components/Screen/SCREEN_EDGE';
import { Words } from '@ValenceMobile/components/Words/Words';
import { theColours } from '@ValenceMobile/theme/theColours';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { useFaceGlow } from '@ValenceMobile/hooks/useFaceGlow';
import { withAlpha } from '@ValenceCore/functions/withAlpha';
import type { ACardHeadProps } from './ACardHead.types';

const RING = 7;

const SIDE = 112;

const GLOW_ABOVE = 140;

const GLOW_HIGH = 520;

const HEAD_TOP = 8;

const CONTENT_STARTS = 72;

const CORNER_CENTRE = 34;

const CORNER_FROM_EDGE = 32;

const TUCKED_SIDE = 40;

const styles = StyleSheet.create({
  glow: { left: -SCREEN_EDGE, position: 'absolute', right: -SCREEN_EDGE, top: -GLOW_ABOVE },
  head: { alignItems: 'center', gap: 6, paddingBottom: 10, paddingTop: HEAD_TOP },
  inRing: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  aside: { left: 0, position: 'absolute', right: 0, top: 12 },
  named: { alignItems: 'center', gap: 4, paddingTop: 12 },
  saying: { alignItems: 'center', gap: 4 },
  ring: { borderWidth: StyleSheet.hairlineWidth, padding: RING },
});

/**
 * The top of a card page in the profile's look: lit from behind in the colour of whoever is
 * watching's face, on the profile itself their face in a ring of glass that can be pressed, and
 * the page's name large with a quieter line under it.
 *
 * @param title - What the page is.
 * @param detail - A quieter line about it.
 * @param inRing - What the disc holds, such as a face; without it there is no disc.
 * @param side - How large the disc is.
 * @param discRef - Given the disc, to find where it is on the screen.
 * @param onRing - Told the disc was pressed, where it can be.
 * @param ringLabel - What pressing the disc does, said to a screen reader.
 * @param lit - Changed to bring the light behind up from dim again.
 * @param tucked - How far the disc is tucked away, from nought to one: as it goes it springs up
 *   into the top right corner, shrinking to the size of the way back across from it, the room it
 *   took closes up, and the name gives way to another.
 * @param isTucked - Whether it is tucked away, or on its way there, which decides which name holds
 *   the room.
 * @param tuckedTitle - The name in place of the page's while the disc is tucked away.
 * @param tuckedDetail - The quieter line under that name.
 */
const ACardHead = ({
  title,
  detail,
  inRing,
  side = SIDE,
  discRef,
  onRing,
  ringLabel,
  lit = 0,
  tucked,
  isTucked = false,
  tuckedTitle,
  tuckedDetail,
}: ACardHeadProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const watching = useQuery(profileQueries.watching());
  const colour = useFaceGlow(watching.data ?? null) ?? colours.accent;
  const { width } = useWindowDimensions();
  const untucked = useSharedValue(0);
  const away = tucked ?? untucked;
  const ringBox = side + RING * 2;
  const toTheCorner = width / 2 - CORNER_FROM_EDGE;
  const upToTheCorner = CORNER_CENTRE - (CONTENT_STARTS + HEAD_TOP + ringBox / 2);
  const smallest = TUCKED_SIDE / ringBox;

  const room = useAnimatedStyle(() => ({
    height: interpolate(away.get(), [0, 1], [ringBox, 0], Extrapolation.CLAMP),
  }));

  const moving = useAnimatedStyle(() => ({
    transform: [
      { translateX: away.get() * toTheCorner },
      { translateY: away.get() * upToTheCorner },
      { scale: Math.max(1 + away.get() * (smallest - 1), smallest * 0.8) },
    ],
  }));

  const ownName = useAnimatedStyle(() => ({
    opacity: interpolate(away.get(), [0, 0.45], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(away.get(), [0, 1], [0, -12], Extrapolation.CLAMP) }],
  }));

  const otherName = useAnimatedStyle(() => ({
    opacity: interpolate(away.get(), [0.35, 1], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(away.get(), [0, 1], [12, 0], Extrapolation.CLAMP) }],
  }));

  const ring = (
    <View
      style={[
        styles.ring,
        {
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.55)',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.9)',
          borderRadius: side / 2 + RING,
        },
      ]}
    >
      <View
        ref={discRef}
        collapsable={false}
        style={[
          styles.inRing,
          {
            backgroundColor: withAlpha(colours.text, 0.08),
            borderRadius: side / 2,
            height: side,
            width: side,
          },
        ]}
      >
        {inRing}
      </View>
    </View>
  );

  return (
    <View>
      <View style={styles.glow}>
        <AGlow colour={colour} high={GLOW_HIGH} lit={lit} />
      </View>
      <ARising>
        <View style={styles.head}>
          {inRing === undefined ? null : (
            <Animated.View style={room}>
              <Animated.View style={moving}>
                {onRing === undefined ? (
                  ring
                ) : (
                  <Button tone="bare" label={ringLabel ?? title} onPress={onRing}>
                    {ring}
                  </Button>
                )}
              </Animated.View>
            </Animated.View>
          )}
          <View style={styles.named}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.saying,
                isTucked && tuckedTitle !== undefined ? styles.aside : null,
                ownName,
              ]}
            >
              <Words size="display" isCentred lines={1}>
                {title}
              </Words>
              {detail === undefined ? null : (
                <Words colour={withAlpha(colours.text, 0.75)} isCentred>
                  {detail}
                </Words>
              )}
            </Animated.View>
            {tuckedTitle === undefined ? null : (
              <Animated.View
                pointerEvents="none"
                style={[styles.saying, isTucked ? null : styles.aside, otherName]}
              >
                <Words size="display" isCentred lines={1}>
                  {tuckedTitle}
                </Words>
                {tuckedDetail === undefined ? null : (
                  <Words colour={withAlpha(colours.text, 0.75)} isCentred>
                    {tuckedDetail}
                  </Words>
                )}
              </Animated.View>
            )}
          </View>
        </View>
      </ARising>
    </View>
  );
};

ACardHead.displayName = 'ACardHead';

export { ACardHead };
