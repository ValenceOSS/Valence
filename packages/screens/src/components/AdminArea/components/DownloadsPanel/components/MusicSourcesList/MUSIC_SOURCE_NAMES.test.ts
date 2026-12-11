import { describe, expect, it } from 'vitest';
import { MUSIC_SOURCE_NAMES } from './MUSIC_SOURCE_NAMES';

describe('MUSIC_SOURCE_NAMES', () => {
  it('names each kind of source', () => {
    expect(MUSIC_SOURCE_NAMES.soulseek()).toBe('Soulseek');
    expect(MUSIC_SOURCE_NAMES.torrent()).toBe('Torrent');
    expect(MUSIC_SOURCE_NAMES.usenet()).toBe('Usenet');
  });
});
