import { describe, expect, it, vi } from 'vitest';
import { toneOfLogo } from './toneOfLogo';

const paintedWith = (pixel: readonly number[]) => () => {
  const data = new Uint8ClampedArray(24 * 24 * 4);

  for (let at = 0; at < data.length; at += 4) {
    data.set(pixel, at);
  }

  return {
    drawImage: vi.fn(),
    getImageData: () => ({ data, width: 24, height: 24, colorSpace: 'srgb' as const }),
  };
};

describe('toneOfLogo', () => {
  it('calls a logo of dark pixels dark and one of light pixels light', () => {
    expect(toneOfLogo(new Image(), paintedWith([20, 20, 20, 255]))).toBe('dark');
    expect(toneOfLogo(new Image(), paintedWith([250, 250, 250, 255]))).toBe('light');
  });

  it('leaves a logo in between, or with nothing opaque, alone', () => {
    expect(toneOfLogo(new Image(), paintedWith([120, 160, 200, 255]))).toBeNull();
    expect(toneOfLogo(new Image(), paintedWith([0, 0, 0, 0]))).toBeNull();
  });

  it('gives up quietly where the picture cannot be read', () => {
    expect(toneOfLogo(new Image())).toBeNull();
    expect(
      toneOfLogo(new Image(), () => ({
        drawImage: () => {
          throw new Error('tainted');
        },
        getImageData: () => ({
          data: new Uint8ClampedArray(4),
          width: 1,
          height: 1,
          colorSpace: 'srgb' as const,
        }),
      })),
    ).toBeNull();
  });
});
