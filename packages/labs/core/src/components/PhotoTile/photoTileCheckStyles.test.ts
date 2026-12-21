import { describe, expect, it } from 'vitest';
import { photoTileCheckStyles } from './photoTileCheckStyles';

describe('photoTileCheckStyles', () => {
  it('shows the check on hover and while selecting', () => {
    expect(photoTileCheckStyles()).toContain('group-hover/tile:opacity-100');
    expect(photoTileCheckStyles()).toContain('group-data-selecting/tile:opacity-100');
  });
});
