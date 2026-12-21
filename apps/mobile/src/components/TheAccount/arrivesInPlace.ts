import { withTiming } from 'react-native-reanimated';
import type { LayoutAnimation, SharedValue } from 'react-native-reanimated';

/**
 * How a part of a card arrives where a swipe has already slid it into place: where it stands, at
 * once, taking over from the swipe, which goes back to nothing in the same moment so neither the
 * part arriving nor anything else the swipe moves is seen to jump.
 *
 * @param pulled - How far the swipe carried what was showing aside.
 * @returns The arrival.
 */
const arrivesInPlace = (pulled: SharedValue<number>) => (): LayoutAnimation => {
  'worklet';
  pulled.set(0);

  return {
    initialValues: { transform: [{ translateX: 0 }] },
    animations: { transform: [{ translateX: withTiming(0, { duration: 0 }) }] },
  };
};

export { arrivesInPlace };
