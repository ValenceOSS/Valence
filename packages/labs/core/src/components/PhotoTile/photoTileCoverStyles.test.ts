import { describe, expect, it } from 'vitest';
import { photoTileCoverStyles } from './photoTileCoverStyles';

describe('photoTileCoverStyles', () => {
  it('lays the open button over the whole tile without pressing it in', () => {
    expect(photoTileCoverStyles()).toContain('inset-0');
    expect(photoTileCoverStyles()).toContain('[transform:none]');
  });
});
