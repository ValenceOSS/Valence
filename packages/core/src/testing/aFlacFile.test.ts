import { describe, expect, it } from 'vitest';
import { aFlacFile } from './aFlacFile';

describe('aFlacFile', () => {
  it('starts as a FLAC does and carries each comment given', () => {
    const bytes = aFlacFile(['TITLE=Opening', 'ALBUM=Record']);

    expect(bytes.subarray(0, 4).toString()).toBe('fLaC');
    expect(bytes.includes(Buffer.from('TITLE=Opening'))).toBe(true);
    expect(bytes.includes(Buffer.from('ALBUM=Record'))).toBe(true);
  });
});
