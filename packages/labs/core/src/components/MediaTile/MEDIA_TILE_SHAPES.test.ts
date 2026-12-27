import { describe, expect, it } from 'vitest';
import { MEDIA_TILE_SHAPES } from './MEDIA_TILE_SHAPES';

describe('MEDIA_TILE_SHAPES', () => {
  it('stands a poster upright, lays a still flat and squares the rest', () => {
    expect(MEDIA_TILE_SHAPES).toEqual({
      poster: 'aspect-[2/3]',
      wide: 'aspect-video',
      square: 'aspect-square',
    });
  });
});
