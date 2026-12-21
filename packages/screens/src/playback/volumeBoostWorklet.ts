import { createPeakLimiter } from '@ValenceScreens/playback/createPeakLimiter';
import { foldIntoStereo } from '@ValenceScreens/playback/foldIntoStereo';
import { stereoWeightsFor } from '@ValenceScreens/playback/stereoWeightsFor';
import { VOLUME_BOOST_PROCESSOR } from '@ValenceScreens/playback/VOLUME_BOOST_PROCESSOR';

const NO_BOOST = 1;

const STEREO = 2;

class VolumeBoostProcessor extends AudioWorkletProcessor {
  static parameterDescriptors = [
    { name: 'boost', defaultValue: NO_BOOST, minValue: NO_BOOST, automationRate: 'k-rate' },
  ] satisfies WorkletParamDescriptor[];

  private readonly limit = createPeakLimiter(sampleRate);

  private channels = STEREO;

  private weights = stereoWeightsFor(STEREO);

  /**
   * Folds, boosts and limits one block of the element's sound into the speakers.
   *
   * @param inputs - The element's sound.
   * @param outputs - The speakers.
   * @param parameters - How much louder, as the page last asked.
   * @returns That the processor stays alive for as long as the element does.
   */
  process(
    inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: Record<string, Float32Array>,
  ): boolean {
    const input = inputs[0] ?? [];
    const [left, right] = outputs[0] ?? [];

    if (left === undefined || right === undefined) {
      return true;
    }

    if (input.length !== this.channels) {
      this.channels = input.length;
      this.weights = stereoWeightsFor(input.length);
    }

    foldIntoStereo(input, this.weights, left, right);
    this.limit(left, right, parameters['boost']?.[0] ?? NO_BOOST);

    return true;
  }
}

registerProcessor(VOLUME_BOOST_PROCESSOR, VolumeBoostProcessor);
