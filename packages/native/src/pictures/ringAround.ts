import { StyleSheet } from 'react-native';

const RING_SHARE = 0.053;

const THINNEST_RING = 2;

const HAIRLINE = StyleSheet.hairlineWidth;

/**
 * How a face of a given size is ringed: the glass band around it, and the picture's disc inside,
 * so the ring and face together fill the size and a face in flight matches the one it lands on.
 *
 * @param side - How wide the face is, ring and all.
 * @returns The band's width and the disc's.
 */
const ringAround = (side: number): { band: number; disc: number } => {
  'worklet';

  const band = Math.max(THINNEST_RING, Math.round(side * RING_SHARE));

  return { band, disc: side - 2 * (band + HAIRLINE) };
};

export { ringAround };
