import { describe, expect, it } from 'vitest';
import { aRadioStation } from './aRadioStation';

describe('aRadioStation', () => {
  it('makes a station, changed where asked', () => {
    expect(aRadioStation().name).toBe('Jazz FM');
    expect(aRadioStation({ isFavourite: true }).isFavourite).toBe(true);
  });
});
