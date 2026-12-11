import { describe, expect, it } from 'vitest';
import { songKeyOf } from './songKeyOf';

describe('songKeyOf', () => {
  it('knows a song on an album however its title is written', () => {
    expect(songKeyOf('homogenic', 'Jóga')).toBe(songKeyOf('homogenic', 'joga'));
    expect(songKeyOf('homogenic', 'Jóga')).not.toBe(songKeyOf('post', 'Jóga'));
  });
});
