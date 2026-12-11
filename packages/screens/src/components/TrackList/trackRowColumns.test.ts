import { describe, expect, it } from 'vitest';
import { trackRowColumns } from './trackRowColumns';

describe('trackRowColumns', () => {
  it('gives the album a column of its own on wide screens only where it is shown', () => {
    expect(trackRowColumns(true)).toContain('md:grid-cols-');
    expect(trackRowColumns(false)).not.toContain('md:');
  });

  it('sizes every column but the song’s and its album’s, so rows line up whatever they hold', () => {
    expect(trackRowColumns(true)).not.toContain('auto');
    expect(trackRowColumns(false, true)).not.toContain('auto');
  });

  it('widens the buttons’ column only for a list with songs to ask for', () => {
    expect(trackRowColumns(false)).toContain('_1.5rem_');
    expect(trackRowColumns(false, true)).toContain('_6rem_');
  });
});
