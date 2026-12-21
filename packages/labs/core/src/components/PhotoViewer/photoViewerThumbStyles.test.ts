import { describe, expect, it } from 'vitest';
import { photoViewerThumbStyles } from './photoViewerThumbStyles';

describe('photoViewerThumbStyles', () => {
  it('rings the thumbnail of the photo being shown', () => {
    expect(photoViewerThumbStyles()).toContain('data-current:opacity-100');
  });
});
