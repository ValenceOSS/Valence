import { describe, expect, it } from 'vitest';
import { marksAnotherVersion } from './marksAnotherVersion';

describe('marksAnotherVersion', () => {
  it('knows a remix, an edit, a live take and the like for another recording', () => {
    expect(
      ['(Radio Edit)', '[Live at Wembley]', '(Extended Mix)', '(Acoustic)', '(Demo)'].map(
        marksAnotherVersion,
      ),
    ).toEqual([true, true, true, true, true]);
  });

  it('knows a year, a remaster or a format for the same one', () => {
    expect(
      ['(1997)', '(2014 Remaster)', '[FLAC]', '(feat. Romanthony)'].map(marksAnotherVersion),
    ).toEqual([false, false, false, false]);
  });
});
