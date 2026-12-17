import { describe, expect, it } from 'vitest';
import { cardTintOf } from './cardTintOf';
import { deepTintOf } from './deepTintOf';

describe('cardTintOf', () => {
  it('averages the lights along the foot of the picture', () => {
    const lights = [
      { color: '#ff0000', at: '10% 10%' },
      { color: 'rgb(0 0 200)', at: '10% 90%' },
      { color: 'rgb(0 0 100)', at: '90% 90%' },
    ];
    expect(cardTintOf(lights)).toBe(deepTintOf([0, 0, 150]));
  });

  it('gives null when no light is placed', () => {
    expect(cardTintOf([{ color: '#ff0000' }])).toBeNull();
    expect(cardTintOf([])).toBeNull();
  });
});
