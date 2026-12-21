import { describe, expect, it } from 'vitest';
import { photoTileStyles } from './photoTileStyles';

describe('photoTileStyles', () => {
  it('tints the tile behind a selected photo', () => {
    expect(photoTileStyles()).toContain('data-selected:bg-');
  });
});
