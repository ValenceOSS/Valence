import { describe, expect, it } from 'vitest';
import { PHOTO_TYPES } from './PHOTO_TYPES';

describe('PHOTO_TYPES', () => {
  it('takes photographs and GIFs, and never a video', () => {
    expect(PHOTO_TYPES).toContain('image/gif');
    expect(PHOTO_TYPES).toContain('image/jpeg');
    expect(PHOTO_TYPES).not.toContain('video/');
  });
});
