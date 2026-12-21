import { glassOf } from './glassOf';

describe('glassOf', () => {
  it('keeps the glass faint over a dark screen', () => {
    expect(glassOf(true)).toEqual({
      band: 'rgba(255, 255, 255, 0.12)',
      edge: 'rgba(255, 255, 255, 0.32)',
    });
  });

  it('makes the glass brighter over a light screen', () => {
    expect(glassOf(false)).toEqual({
      band: 'rgba(255, 255, 255, 0.55)',
      edge: 'rgba(255, 255, 255, 0.9)',
    });
  });
});
