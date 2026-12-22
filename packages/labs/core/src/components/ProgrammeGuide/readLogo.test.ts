import { describe, expect, it, vi } from 'vitest';
import { readLogo } from './readLogo';

const SIZE = 64;

const painted =
  (pixel: readonly number[], isInside: (x: number, y: number) => boolean = () => true) =>
  () => {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4);

    for (let at = 0; at < data.length; at += 4) {
      if (isInside((at / 4) % SIZE, Math.floor(at / 4 / SIZE))) {
        data.set(pixel, at);
      }
    }

    return {
      drawImage: vi.fn(),
      getImageData: () => ({ data, width: SIZE, height: SIZE, colorSpace: 'srgb' as const }),
    };
  };

describe('readLogo', () => {
  it('calls a logo of dark pixels dark and one of light pixels light, with nothing to crop', () => {
    expect(readLogo(new Image(), painted([20, 20, 20, 255]))).toEqual({ tone: 'dark', crop: null });
    expect(readLogo(new Image(), painted([250, 250, 250, 255]))).toEqual({
      tone: 'light',
      crop: null,
    });
  });

  it('leaves a logo in between untoned, and crops away its empty margin', () => {
    expect(
      readLogo(
        new Image(),
        painted([120, 160, 200, 255], (x, y) => x >= 16 && x < 48 && y >= 24 && y < 40),
      ),
    ).toEqual({ tone: null, crop: 'inset(38% 25% 38% 25%)' });
  });

  it('gives up quietly on a logo with nothing opaque, or one that cannot be read', () => {
    expect(readLogo(new Image(), painted([0, 0, 0, 0]))).toBeNull();
    expect(readLogo(new Image())).toBeNull();
    expect(
      readLogo(new Image(), () => ({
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
