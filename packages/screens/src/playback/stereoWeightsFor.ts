type Speaker = 'M' | 'FL' | 'FR' | 'FC' | 'LFE' | 'BL' | 'BR' | 'BC' | 'SL' | 'SR';

type StereoWeight = readonly [left: number, right: number];

const HALF_POWER = Math.SQRT1_2;

const UNHEARD: StereoWeight = [0, 0];

const LAYOUTS: Readonly<Record<number, readonly Speaker[]>> = {
  1: ['M'],
  2: ['FL', 'FR'],
  3: ['FL', 'FR', 'FC'],
  4: ['FL', 'FR', 'BL', 'BR'],
  5: ['FL', 'FR', 'FC', 'BL', 'BR'],
  6: ['FL', 'FR', 'FC', 'LFE', 'BL', 'BR'],
  7: ['FL', 'FR', 'FC', 'LFE', 'BC', 'SL', 'SR'],
  8: ['FL', 'FR', 'FC', 'LFE', 'BL', 'BR', 'SL', 'SR'],
};

const INTO_STEREO: Readonly<Record<Speaker, StereoWeight>> = {
  M: [1, 1],
  FL: [1, 0],
  FR: [0, 1],
  FC: [HALF_POWER, HALF_POWER],
  LFE: [HALF_POWER, HALF_POWER],
  BC: [HALF_POWER, HALF_POWER],
  BL: [HALF_POWER, 0],
  SL: [HALF_POWER, 0],
  BR: [0, HALF_POWER],
  SR: [0, HALF_POWER],
};

/**
 * Weighs each channel of a track into the left and right speaker, as Chromium folds surround into
 * stereo itself.
 *
 * @param channels - How many channels the track has, in the order a browser decodes them.
 * @returns One left and right weight for each channel, keeping only the front pair past 7.1.
 */
const stereoWeightsFor = (channels: number): StereoWeight[] => {
  const layout = LAYOUTS[channels];

  if (layout !== undefined) {
    return layout.map((speaker) => INTO_STEREO[speaker]);
  }

  return Array.from(
    { length: channels },
    (_, index) => [INTO_STEREO.FL, INTO_STEREO.FR][index] ?? UNHEARD,
  );
};

export type { StereoWeight };

export { stereoWeightsFor };
