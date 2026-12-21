import { stereoWeightsFor } from '@ValenceScreens/playback/stereoWeightsFor';

const HALF = Math.SQRT1_2;

describe('stereoWeightsFor', () => {
  it('sends mono to both speakers whole', () => {
    expect(stereoWeightsFor(1)).toEqual([[1, 1]]);
  });

  it('leaves stereo as it is', () => {
    expect(stereoWeightsFor(2)).toEqual([
      [1, 0],
      [0, 1],
    ]);
  });

  it('keeps the centre of 5.1, where the voices are, in both speakers along with the LFE', () => {
    expect(stereoWeightsFor(6)).toEqual([
      [1, 0],
      [0, 1],
      [HALF, HALF],
      [HALF, HALF],
      [HALF, 0],
      [0, HALF],
    ]);
  });

  it('keeps every channel of 7.1, each surround on its own side', () => {
    expect(stereoWeightsFor(8)).toEqual([
      [1, 0],
      [0, 1],
      [HALF, HALF],
      [HALF, HALF],
      [HALF, 0],
      [0, HALF],
      [HALF, 0],
      [0, HALF],
    ]);
  });

  it('reads five channels as 5.0, with no LFE among them', () => {
    expect(stereoWeightsFor(5)).toEqual([
      [1, 0],
      [0, 1],
      [HALF, HALF],
      [HALF, 0],
      [0, HALF],
    ]);
  });

  it('puts the back centre of 6.1 in both speakers', () => {
    expect(stereoWeightsFor(7)[4]).toEqual([HALF, HALF]);
  });

  it('reads three channels with a centre and four as two pairs', () => {
    expect(stereoWeightsFor(3)[2]).toEqual([HALF, HALF]);
    expect(stereoWeightsFor(4)).toEqual([
      [1, 0],
      [0, 1],
      [HALF, 0],
      [0, HALF],
    ]);
  });

  it('keeps only the front pair of a layout past 7.1', () => {
    expect(stereoWeightsFor(10)).toEqual([
      [1, 0],
      [0, 1],
      ...Array.from({ length: 8 }, () => [0, 0]),
    ]);
  });

  it('has nothing to weigh for no channels', () => {
    expect(stereoWeightsFor(0)).toEqual([]);
  });
});
