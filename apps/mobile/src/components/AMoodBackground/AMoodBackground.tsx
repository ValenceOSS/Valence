import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { HOUSE_BLOOMS } from "@ValenceNative/pictures/HOUSE_BLOOMS";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { glowOf } from "@ValenceNative/pictures/glowOf";
import { theColours } from "@ValenceMobile/theme/theColours";
import { APaletteLayer } from "@ValenceMobile/components/AMoodBackground/components/APaletteLayer/APaletteLayer";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import { EASINGS } from "@ValenceMobile/theme/EASINGS";
import type {
  ALight,
  AMoodBackgroundProps,
} from "@ValenceMobile/components/AMoodBackground/AMoodBackground.types";

const CHANGES_OVER = 1200;

const CROSSES_OVER = 400;

const GLOW_HIGH = 560;

const GLOW_SHAPED_FOR = 440;

const NO_LIGHTS: readonly string[] = [];

const NO_PALETTE: readonly ALight[] = [];

const styles = StyleSheet.create({
  fills: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  glow: { left: 0, position: "absolute", right: 0, top: 0 },
});

/**
 * The lights behind the way in, as the web's mood background draws them: soft blooms of colour
 * across the screen, fading into the page towards the foot. Unlike the web's they hold still, so
 * while nothing in it is changing the whole of it is kept as one picture — on Android as well as
 * the iPhone — and a page moving over it or beneath it costs one layer rather than a screenful of
 * them. While its colours crossfade it is drawn as it is rather than kept, since a picture of
 * something fading has to be taken again on every frame of the fade; each set of colours crossing
 * is kept as a picture of its own instead.
 *
 * With no lights of its own it is lit in the house colours. Given some — the colour of whoever
 * was picked — the house colours give way to that person's glow, as strong as the one behind their
 * profile once they are in, and the change is a slow crossfade rather than a cut; from one person's
 * colour to the next it crosses quicker, so it keeps up with faces swiped past. On a screen wider
 * than a phone the glow reaches further down as well as across, keeping the shape it has on a
 * phone, so it fades out before its edge rather than being cut off along it.
 *
 * Given a palette instead — the colours read from a picture, as the home page reads its hero — each
 * colour blooms where it was read, as strongly as it is vivid, laid out as the web lays out its
 * orbs, and a new palette fades in as the last fades out, so the page changes colour with the hero
 * rather than jumping. Drawn with its palette already known — the player opening onto a cover whose
 * colours were read ahead — it starts lit in them, without the house colours beneath or a fade, so
 * nothing is drawn or crossed that would never be seen. For somebody who has asked their phone for
 * less motion, every change is a cut.
 *
 * @param lights - The colours to light it with, or none for the house colours.
 * @param palette - Colours read from a picture, each with where it belongs, which light it instead.
 * @param ground - The colour beneath the lights, drawn as part of the same picture, for a page that
 *   would otherwise lay it under them as a screenful of its own.
 * @param veil - A colour laid over the lights, drawn as part of the same picture, for the same
 *   reason.
 */
const AMoodBackground = ({
  lights = NO_LIGHTS,
  palette = NO_PALETTE,
  ground,
  veil,
}: AMoodBackgroundProps) => {
  const colours = useTheColours();
  const { width } = useWindowDimensions();
  const glowHigh = { height: GLOW_HIGH * Math.max(1, width / GLOW_SHAPED_FOR) };
  const isDark = colours.surface === theColours.dark.surface;
  const isStill = usePrefersStillness();
  const [lit] = useState(() => new Animated.Value(lights.length === 0 ? 0 : 1));
  const [held, setHeld] = useState(lights[0] ?? null);
  const [was, setWas] = useState<string | null>(null);
  const [crossed] = useState(() => new Animated.Value(1));
  const heldNow = useRef(lights[0] ?? null);
  const chosen = lights[0] ?? null;
  const paletteKey = palette.map((light) => light.colour).join("|");
  const [layers, setLayers] = useState<
    { key: string; palette: readonly ALight[]; isLeaving: boolean; isThereAlready?: boolean }[]
  >(() =>
    paletteKey === "" ? [] : [{ key: paletteKey, palette, isLeaving: false, isThereAlready: true }],
  );
  const [paletted] = useState(() => new Animated.Value(paletteKey === "" ? 0 : 1));
  const [hasHouseLights, setHasHouseLights] = useState(paletteKey === "");

  const lookingAt = `${paletteKey}/${chosen ?? ""}`;
  const [settledOn, setSettledOn] = useState(lookingAt);

  if (paletteKey === "" && !hasHouseLights) {
    setHasHouseLights(true);
  }

  const houseShows = useMemo(
    () =>
      Animated.multiply(
        lit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        paletted.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
      ),
    [lit, paletted],
  );

  const heldBloom = useMemo(() => (held === null ? null : glowOf(held, isDark)), [held, isDark]);
  const wasBloom = useMemo(() => (was === null ? null : glowOf(was, isDark)), [was, isDark]);
  const heldShows = useMemo(() => Animated.multiply(lit, crossed), [lit, crossed]);
  const wasShows = useMemo(
    () => Animated.multiply(lit, crossed.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })),
    [lit, crossed],
  );

  useEffect(() => {
    const settling = setTimeout(
      () => {
        setSettledOn(lookingAt);
      },
      isStill ? 0 : CHANGES_OVER + 100,
    );

    return () => {
      clearTimeout(settling);
    };
  }, [lookingAt, isStill]);

  useEffect(() => {
    const toValue = paletteKey === "" ? 0 : 1;

    if (isStill) {
      paletted.setValue(toValue);
    } else {
      Animated.timing(paletted, {
        toValue,
        duration: CHANGES_OVER,
        easing: EASINGS.outCubic,
        useNativeDriver: true,
      }).start();
    }

    if (paletteKey === "") {
      return undefined;
    }

    if (isStill) {
      setLayers([{ key: paletteKey, palette, isLeaving: false, isThereAlready: true }]);

      return undefined;
    }

    setLayers((was) => [
      ...was
        .filter((layer) => layer.key !== paletteKey)
        .map((layer) => ({ ...layer, isLeaving: true })),
      { key: paletteKey, palette, isLeaving: false },
    ]);

    const settled = setTimeout(() => {
      setLayers((was) => was.filter((layer) => !layer.isLeaving));
    }, CHANGES_OVER + 100);

    return () => {
      clearTimeout(settled);
    };
  }, [palette, paletteKey, paletted, isStill]);

  useEffect(() => {
    const before = heldNow.current;

    if (chosen !== null) {
      heldNow.current = chosen;
      setHeld(chosen);
    }

    if (chosen !== null && before !== null && before !== chosen && !isStill) {
      setWas(before);
      crossed.setValue(0);
      Animated.timing(crossed, {
        toValue: 1,
        duration: CROSSES_OVER,
        easing: EASINGS.inOutQuad,
        useNativeDriver: true,
      }).start();
    }

    if (isStill) {
      lit.setValue(chosen === null ? 0 : 1);

      return;
    }

    Animated.timing(lit, {
      toValue: chosen === null ? 0 : 1,
      duration: CHANGES_OVER,
      easing: EASINGS.outCubic,
      useNativeDriver: true,
    }).start();
  }, [chosen, lit, crossed, isStill]);

  return (
    <View
      pointerEvents="none"
      style={[styles.fills, ground === undefined ? null : { backgroundColor: ground }]}
      shouldRasterizeIOS={settledOn === lookingAt}
      renderToHardwareTextureAndroid={settledOn === lookingAt}
    >
      {hasHouseLights ? (
        <Animated.View
          style={[
            styles.fills,
            { experimental_backgroundImage: HOUSE_BLOOMS, opacity: houseShows },
          ]}
        />
      ) : null}

      {wasBloom === null ? null : (
        <Animated.View
          style={[
            styles.glow,
            glowHigh,
            { experimental_backgroundImage: wasBloom, opacity: wasShows },
          ]}
        />
      )}

      <Animated.View
        style={[
          styles.glow,
          glowHigh,
          heldBloom === null ? null : { experimental_backgroundImage: heldBloom },
          { opacity: heldShows },
        ]}
      />

      {layers.map((layer) => (
        <APaletteLayer
          key={layer.key}
          palette={layer.palette}
          isLeaving={layer.isLeaving}
          isThereAlready={layer.isThereAlready === true}
        />
      ))}

      <View
        style={[
          styles.fills,
          {
            experimental_backgroundImage: `linear-gradient(to bottom, ${withAlpha(colours.surface, 0)} 38%, ${colours.surface} 96%)`,
          },
        ]}
      />

      {veil === undefined ? null : <View style={[styles.fills, { backgroundColor: veil }]} />}
    </View>
  );
};

AMoodBackground.displayName = "AMoodBackground";

export { AMoodBackground };
