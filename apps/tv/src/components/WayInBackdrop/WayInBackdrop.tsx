import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheScreen } from "@ValenceTv/platform/useTheScreen";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import { DotField } from "@ValenceTv/components/DotField/DotField";
import { tokens } from "@ValenceTv/theme/tokens";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { glowOf } from "@ValenceNative/pictures/glowOf";
import { HOUSE_BLOOMS } from "@ValenceNative/pictures/HOUSE_BLOOMS";
import type {
  GlowLayer,
  WayInBackdropProps,
} from "@ValenceTv/components/WayInBackdrop/WayInBackdrop.types";

const CHANGES_OVER_MS = 1200;

const CROSSES_OVER_MS = 400;

const DOTS_REACH = 0.7;

const DOTS_FADE = 0.45;

const EASES_OUT = Easing.out(Easing.cubic);

const EASES_IN_OUT = Easing.inOut(Easing.quad);

/**
 * The lights behind every screen of the way in and behind the account page, as the phone lights
 * its own: soft blooms of the
 * house's blues while nobody is picked, giving way to the glow of whoever is — their own colour
 * whatever their picture — in a slow crossfade, and from one person's colour to the next in a
 * quicker one, so it keeps up with the remote moving along the faces. A field of fine dots lies over
 * the top of it, fading out as it goes down, and it all fades into the page towards the foot.
 *
 * Held once behind the whole way in rather than drawn again by each screen, so moving from one
 * screen to the next carries the light across instead of cutting it. Each colour keeps its own layer
 * for as long as it shows: a new one fades in over the others as they fade out, and they go once it
 * is in, so the remote racing along the faces never shows a layer changing colour under its fade.
 * For somebody who has asked for less motion every change is a cut.
 *
 * @param tint - The colour of whoever is picked, or nothing for the house's own.
 */
const WayInBackdrop = ({ tint = null }: WayInBackdropProps) => {
  const screen = useTheScreen();
  const isStill = useKeepsStill();
  const [lit] = useState(() => new Animated.Value(tint === null ? 0 : 1));
  const [layers, setLayers] = useState<GlowLayer[]>(() =>
    tint === null ? [] : [{ key: 0, colour: tint, shows: new Animated.Value(1) }],
  );
  const nextKey = useRef(1);

  const houseShows = useMemo(
    () => lit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    [lit],
  );

  useEffect(() => {
    if (tint !== null) {
      setLayers((now) => {
        if (now.at(-1)?.colour === tint) {
          return now;
        }

        const key = nextKey.current;

        nextKey.current += 1;

        return [...now, { key, colour: tint, shows: new Animated.Value(now.length === 0 ? 1 : 0) }];
      });
    }

    if (isStill) {
      lit.setValue(tint === null ? 0 : 1);

      return;
    }

    Animated.timing(lit, {
      toValue: tint === null ? 0 : 1,
      duration: CHANGES_OVER_MS,
      easing: EASES_OUT,
      useNativeDriver: true,
    }).start();
  }, [tint, lit, isStill]);

  useEffect(() => {
    const newest = layers.at(-1);

    if (newest === undefined || layers.length === 1) {
      return;
    }

    const leaveTheNewest = () => {
      setLayers((now) => {
        const from = now.indexOf(newest);

        return from <= 0 ? now : now.slice(from);
      });
    };

    if (isStill) {
      newest.shows.setValue(1);
      leaveTheNewest();

      return;
    }

    const crossing = Animated.parallel(
      layers.map((layer) =>
        Animated.timing(layer.shows, {
          toValue: layer === newest ? 1 : 0,
          duration: CROSSES_OVER_MS,
          easing: EASES_IN_OUT,
          useNativeDriver: true,
        }),
      ),
    );

    crossing.start(({ finished }) => {
      if (finished) {
        leaveTheNewest();
      }
    });
  }, [layers, isStill]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.surface]} pointerEvents="none">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { experimental_backgroundImage: HOUSE_BLOOMS, opacity: houseShows },
        ]}
      />

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: lit }]}>
        {layers.map((layer) => (
          <Animated.View
            key={layer.key}
            style={[
              StyleSheet.absoluteFill,
              {
                experimental_backgroundImage: glowOf(layer.colour, true, true),
                opacity: layer.shows,
              },
            ]}
          />
        ))}
      </Animated.View>

      <LinearGradient
        colors={[withAlpha(tokens.colours.canvas, 0), tokens.colours.canvas]}
        locations={[0.38, 0.96]}
        style={StyleSheet.absoluteFill}
      />

      <DotField high={screen.height * DOTS_REACH} fadesOver={screen.height * DOTS_FADE} />
    </View>
  );
};

WayInBackdrop.displayName = "WayInBackdrop";

const styles = StyleSheet.create({
  surface: { backgroundColor: tokens.colours.canvas, overflow: "hidden" },
});

export { WayInBackdrop };
