import { describe, expect, it } from 'vitest';
import { photoTileStyles } from './photoTileStyles';

describe('photoTileStyles', () => {
  it('rings a ticked photo and settles it back on the bounce', () => {
    expect(photoTileStyles()).toContain('data-selected:after:opacity-100');
    expect(photoTileStyles()).toContain('var(--bounce-ease)');
  });
});
