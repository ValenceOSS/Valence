import { describe, expect, it } from 'vitest';
import type { IAudioMetadata } from 'music-metadata';
import { soundOf } from './soundOf';

/**
 * What a reader says of a file's format, with only the parts this looks at.
 *
 * @param format - The parts.
 * @returns The metadata.
 */
const metaOf = (format: Partial<IAudioMetadata['format']>): IAudioMetadata => ({
  format: { trackInfo: [], tagTypes: [], ...format },
  native: {},
  common: {
    track: { no: null, of: null },
    disk: { no: null, of: null },
    movementIndex: { no: null, of: null },
  },
  quality: { warnings: [] },
});

describe('soundOf', () => {
  it('says how long a file of sound lasts', () => {
    expect(soundOf(metaOf({ codec: 'AAC', duration: 61, hasAudio: true }))).toBe(61);
  });

  it('says there is no sound where the file holds none', () => {
    expect(() => soundOf(metaOf({ duration: 61, hasAudio: false }))).toThrow(
      'This file opens, but there’s no sound in it.',
    );
    expect(() => soundOf(metaOf({ duration: 61 }))).toThrow(
      'This file opens, but there’s no sound in it.',
    );
  });

  it('says its length could not be told where it does not say', () => {
    expect(() => soundOf(metaOf({ codec: 'MPEG 1 Layer 3' }))).toThrow(
      'This file opens, but Valence couldn’t tell how long it is. It may be damaged or cut short.',
    );
  });
});
