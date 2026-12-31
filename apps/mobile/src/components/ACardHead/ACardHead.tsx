import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { ACardGlow } from "@ValenceMobile/components/ACardGlow/ACardGlow";
import { AGlassRing } from "@ValenceMobile/components/AGlassRing/AGlassRing";
import { RING_WIDTH } from "@ValenceMobile/components/AGlassRing/RING_WIDTH";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { ARising } from "@ValenceMobile/components/ARising/ARising";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { useIsShortScreen } from "@ValenceMobile/hooks/useIsShortScreen";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";
import type { ACardHeadProps } from "@ValenceMobile/components/ACardHead/ACardHead.types";

const SIDE = 112;

const SHORT_SIDE = 88;

const HEAD_TOP = 8;

const CONTENT_STARTS = 72;

const ARROW_TOP = 14;

const ARROW_LEFT = 12;

const ARROW_SIDE = 40;

const TUCKED_LIFT = 14;

const RING_RAISED = 12;

const NAME_TOP = 12;

const styles = StyleSheet.create({
  head: { alignItems: "center", gap: 6, paddingBottom: 10, paddingTop: HEAD_TOP },
  aside: { left: 0, position: "absolute", right: 0, top: NAME_TOP },
  raised: { marginTop: -RING_RAISED },
  named: { alignItems: "center", gap: 4, paddingTop: NAME_TOP },
  saying: { alignItems: "center", gap: 4 },
});

/**
 * The top of a card page in the profile's look: lit from behind in the colour whoever is watching
 * chose for their profile, on the profile itself their face in a ring of glass that can be pressed,
 * and the page's name large with a quieter line under it.
 *
 * @param title - What the page is.
 * @param detail - A quieter line about it.
 * @param inRing - What the disc holds, such as a face; without it there is no disc.
 * @param ringMark - A mark drawn over the ring's edge, outside the disc so none of it is cut away,
 *   moving with the ring as it tucks.
 * @param side - How large the disc is, smaller by default on a short screen, where the name is
 *   drawn smaller too.
 * @param discRef - Given the disc, to find where it is on the screen.
 * @param onRing - Told the disc was pressed, where it can be.
 * @param ringLabel - What pressing the disc does, said to a screen reader.
 * @param lit - Changed to bring the light behind up from dim again.
 * @param hasGlow - Whether it draws the light behind it, or leaves it to each page under it.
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
  ringMark,
  side: sideAsked,
  discRef,
  onRing,
  ringLabel,
  lit = 0,
  hasGlow = true,
  tucked,
  isTucked = false,
  tuckedTitle,
  tuckedDetail,
}: ACardHeadProps) => {
  const colours = useTheColours();
  const { width } = useWindowDimensions();
  const [across, setAcross] = useState<number | null>(null);
  const isShort = useIsShortScreen();
  const larger = useHowLargeToDraw();
  const side = sideAsked ?? (isShort ? SHORT_SIDE : SIDE) * larger;
  const tuckedSide = ARROW_SIDE * larger;
  const nameSize = isShort ? "title" : "display";
  const untucked = useSharedValue(0);
  const away = tucked ?? untucked;
  const ringBox = side + RING_WIDTH * 2;
  const toTheCorner =
    (across === null ? width : across + SCREEN_EDGE_DRAWN * 2) / 2 -
    (ARROW_LEFT * larger + tuckedSide / 2);
  const upToTheCorner =
    ARROW_TOP + tuckedSide / 2 - (CONTENT_STARTS + HEAD_TOP - RING_RAISED + ringBox / 2);
  const smallest = tuckedSide / ringBox;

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

  const lifted = useAnimatedStyle(() => ({
    marginTop: interpolate(away.get(), [0, 1], [0, -TUCKED_LIFT], Extrapolation.CLAMP),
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
    <AGlassRing side={side} {...(discRef === undefined ? {} : { discRef })}>
      {inRing}
    </AGlassRing>
  );

  return (
    <View
      onLayout={(event) => {
        setAcross(event.nativeEvent.layout.width);
      }}
    >
      {hasGlow ? <ACardGlow lit={lit} /> : null}
      <ARising>
        <View style={[styles.head, inRing === undefined ? null : styles.raised]}>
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
                {ringMark === undefined ? null : (
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    {ringMark}
                  </View>
                )}
              </Animated.View>
            </Animated.View>
          )}
          <Animated.View style={[styles.named, inRing === undefined ? null : lifted]}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.saying,
                isTucked && tuckedTitle !== undefined ? styles.aside : null,
                ownName,
              ]}
            >
              <Words size={nameSize} isCentred lines={1} isShrunkToFit>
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
                <Words size={nameSize} isCentred lines={1} isShrunkToFit>
                  {tuckedTitle}
                </Words>
                {tuckedDetail === undefined ? null : (
                  <Words colour={withAlpha(colours.text, 0.75)} isCentred>
                    {tuckedDetail}
                  </Words>
                )}
              </Animated.View>
            )}
          </Animated.View>
        </View>
      </ARising>
    </View>
  );
};

ACardHead.displayName = "ACardHead";

export { ACardHead };
