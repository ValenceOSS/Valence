import { StyleSheet } from 'react-native';

import { ringAround } from './ringAround';

describe('ringAround', () => {
  it('gives the band a share of the face and the disc the rest', () => {
    const { band, disc } = ringAround(200);

    expect(band).toBe(11);
    expect(disc).toBe(200 - 2 * (11 + StyleSheet.hairlineWidth));
  });

  it('never draws the band thinner than two points on a small face', () => {
    expect(ringAround(20).band).toBe(2);
  });

  it('fills the size with the ring and the face together', () => {
    const { band, disc } = ringAround(96);

    expect(disc + 2 * (band + StyleSheet.hairlineWidth)).toBe(96);
  });
});
