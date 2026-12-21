import type { StereoWeight } from '@ValenceScreens/playback/stereoWeightsFor';

/**
 * Folds one block of a track's channels into the left and right speaker by each channel's weights.
 *
 * @param input - The track's channels for this block.
 * @param weights - Each channel's left and right weight, from stereoWeightsFor.
 * @param left - The left speaker, written into.
 * @param right - The right speaker, written into.
 */
const foldIntoStereo = (
  input: readonly Float32Array[],
  weights: readonly StereoWeight[],
  left: Float32Array,
  right: Float32Array,
): void => {
  left.fill(0);
  right.fill(0);

  for (let index = 0; index < input.length; index += 1) {
    const channel = input[index];
    const [leftWeight, rightWeight] = weights[index] ?? [0, 0];

    for (let frame = 0; channel !== undefined && frame < left.length; frame += 1) {
      const sample = channel[frame] ?? 0;

      left[frame] = (left[frame] ?? 0) + sample * leftWeight;
      right[frame] = (right[frame] ?? 0) + sample * rightWeight;
    }
  }
};

export { foldIntoStereo };
