import { foldIntoStereo } from '@ValenceScreens/playback/foldIntoStereo';
import { stereoWeightsFor } from '@ValenceScreens/playback/stereoWeightsFor';

const FRAMES = 4;

const steady = (value: number) => new Float32Array(FRAMES).fill(value);

const speakers = () => [steady(0), steady(0)] as const;

describe('foldIntoStereo', () => {
  it('leaves a stereo track on its own sides', () => {
    const [left, right] = speakers();

    foldIntoStereo([steady(0.1), steady(0.2)], stereoWeightsFor(2), left, right);

    expect(left[0]).toBeCloseTo(0.1);
    expect(right[0]).toBeCloseTo(0.2);
  });

  it('puts a 5.1 track’s centre into both speakers', () => {
    const [left, right] = speakers();
    const channels = [0, 0, 1, 0, 0, 0].map(steady);

    foldIntoStereo(channels, stereoWeightsFor(6), left, right);

    expect(left[0]).toBeCloseTo(Math.SQRT1_2);
    expect(right[0]).toBeCloseTo(Math.SQRT1_2);
  });

  it('adds each surround to its own side', () => {
    const [left, right] = speakers();
    const channels = [0.2, 0.1, 0, 0, 0.4, 0].map(steady);

    foldIntoStereo(channels, stereoWeightsFor(6), left, right);

    expect(left[0]).toBeCloseTo(0.2 + 0.4 * Math.SQRT1_2);
    expect(right[0]).toBeCloseTo(0.1);
  });

  it('writes over whatever the speakers held before', () => {
    const [left, right] = speakers();

    left.fill(0.9);
    right.fill(0.9);
    foldIntoStereo([], stereoWeightsFor(0), left, right);

    expect([...left, ...right].every((sample) => sample === 0)).toBe(true);
  });

  it('leaves out a channel it has no weights for', () => {
    const [left, right] = speakers();

    foldIntoStereo([steady(0.1), steady(0.2), steady(0.9)], stereoWeightsFor(2), left, right);

    expect(left[0]).toBeCloseTo(0.1);
    expect(right[0]).toBeCloseTo(0.2);
  });
});
