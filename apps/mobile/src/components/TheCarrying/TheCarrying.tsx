import { useLayoutEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { THE_CARRIED } from '@ValenceMobile/carrying/THE_CARRIED';
import { WAITS_FOR_DRAWING } from '@ValenceMobile/carrying/WAITS_FOR_DRAWING';
import { useTheCarried } from '@ValenceMobile/carrying/useTheCarried';
import { ACarriedCopy } from '@ValenceMobile/components/TheCarrying/components/ACarriedCopy/ACarriedCopy';
import { usePrefersStillness } from '@ValenceNative/motion/usePrefersStillness';

const NOT_WAITED_FOR = { waitFor: () => () => undefined };

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, elevation: 20, zIndex: 20 },
});

/**
 * The layer above every screen that Valence's mark and faces are carried in between screens, one
 * copy of each thing a screen has shown, kept ready off the screen and shown only while it flies.
 */
const TheCarrying = () => {
  const carried = useTheCarried();
  const layer = useAnimatedRef();
  const isStill = usePrefersStillness();

  useLayoutEffect(() => {
    THE_CARRIED.layerIs(layer);

    return () => {
      THE_CARRIED.layerIs(null);
    };
  }, [layer]);

  const kept = THE_CARRIED.kept();
  const tags = [
    ...new Set([...carried.holders.keys(), ...carried.flights.keys(), ...kept.keys()]),
  ].sort((one, other) => one.localeCompare(other));

  return (
    <WAITS_FOR_DRAWING.Provider value={NOT_WAITED_FOR}>
      <Animated.View
        ref={layer}
        collapsable={false}
        pointerEvents="none"
        style={styles.layer}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {tags.map((tag) => {
          const flight = carried.flights.get(tag) ?? null;
          const holder = carried.holders.get(tag);
          const place = holder === undefined ? undefined : carried.places.get(holder);
          const landing =
            flight === null || flight.to === null ? undefined : carried.places.get(flight.to);
          const draws = flight?.draws ?? place?.draws ?? kept.get(tag);

          return draws === undefined ? null : (
            <ACarriedCopy
              key={tag}
              tag={tag}
              flight={flight}
              landsOn={flight?.to ?? null}
              draws={draws}
              to={landing?.at ?? null}
              adds={landing?.adds ?? null}
              layer={layer}
              isStill={isStill}
            />
          );
        })}
      </Animated.View>
    </WAITS_FOR_DRAWING.Provider>
  );
};

TheCarrying.displayName = 'TheCarrying';

export { TheCarrying };
