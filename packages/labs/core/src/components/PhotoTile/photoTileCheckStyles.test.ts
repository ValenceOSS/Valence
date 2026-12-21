import { describe, expect, it } from 'vitest';
import { photoTileCheckStyles } from './photoTileCheckStyles';

describe('photoTileCheckStyles', () => {
  it('sets the tick on a glass plate shown on hover, while selecting and once ticked', () => {
    expect(photoTileCheckStyles()).toContain('bg-(--glass-fill)');
    expect(photoTileCheckStyles()).toContain('group-data-selected/tile:opacity-100');
  });
});
