import { describe, expect, it } from 'vitest';
import { trackListColumns } from './trackListColumns';

describe('trackListColumns', () => {
  it('sorts a list by where a song sits, its title, its album and how long it is', () => {
    expect(trackListColumns.map((column) => column.id)).toEqual([
      'position',
      'title',
      'album',
      'duration',
    ]);
  });
});
