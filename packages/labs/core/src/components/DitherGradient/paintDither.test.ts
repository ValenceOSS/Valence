import { describe, expect, it } from 'vitest';
import { paintDither } from '@ValenceLabs/core/components/DitherGradient/paintDither';

describe('paintDither', () => {
  it('paints every pixel opaque', () => {
    const image = {
      width: 2,
      height: 2,
      data: new Uint8ClampedArray(16),
      colorSpace: 'srgb' as const,
    };

    paintDither(image, 0);

    expect([...image.data].filter((_, index) => index % 4 === 3)).toEqual([255, 255, 255, 255]);
  });
});
