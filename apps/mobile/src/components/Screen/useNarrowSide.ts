import { useWindowDimensions } from 'react-native';
import { SCREEN_EDGE_DRAWN } from '@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN';
import { useHowLargeToDraw } from '@ValenceMobile/hooks/useHowLargeToDraw';

const NARROW_AT_MOST = 480;

/**
 * How far in from each side of the screen a narrow page starts, as a step of the way in is: the
 * screen's own margin on a phone, and on anything wider enough to keep the page to about a phone's
 * width in the middle.
 *
 * @returns How far in from each side it starts.
 */
const useNarrowSide = (): number => {
  const { width } = useWindowDimensions();
  const larger = useHowLargeToDraw();

  return Math.max(SCREEN_EDGE_DRAWN, (width - NARROW_AT_MOST * larger) / 2);
};

export { useNarrowSide };
