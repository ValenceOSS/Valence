import { describe, expect, it, vi } from "vitest";
import { readLogo } from "@ValenceLabs/core/components/ProgrammeGuide/readLogo";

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
      getImageData: () => ({ data, width: SIZE, height: SIZE, colorSpace: "srgb" as const }),
    };
  };

describe("readLogo", () => {
  it("calls a logo of dark pixels dark and one of light pixels light, with nothing to crop", () => {
    expect(
      readLogo(
        new Image(),
        painted([20, 20, 20, 255], (x) => x > 0),
      ),
    ).toEqual({
      tone: "dark",
      crop: null,
    });
    expect(
      readLogo(
        new Image(),
        painted([250, 250, 250, 255], (x) => x > 0),
      ),
    ).toEqual({
      tone: "light",
      crop: null,
    });
  });

  it("leaves a logo in between untoned, and crops away its empty margin", () => {
    expect(
      readLogo(
        new Image(),
        painted([120, 160, 200, 255], (x, y) => x >= 16 && x < 48 && y >= 24 && y < 40),
      ),
    ).toEqual({ tone: null, crop: { x: 15 / 64, y: 23 / 64, width: 34 / 64, height: 18 / 64 } });
  });

  it("takes a solid ground matching the corner as margin, and reads only what is drawn on it", () => {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4);

    for (let at = 0; at < data.length; at += 4) {
      const x = (at / 4) % SIZE;

      data.set(x >= 8 && x < 56 ? [250, 250, 250, 255] : [0, 0, 0, 255], at);
    }

    expect(
      readLogo(new Image(), () => ({
        drawImage: vi.fn(),
        getImageData: () => ({ data, width: SIZE, height: SIZE, colorSpace: "srgb" as const }),
      })),
    ).toEqual({ tone: "light", crop: { x: 7 / 64, y: 0, width: 50 / 64, height: 1 } });
  });

  it("gives up quietly on a logo with nothing opaque, or one that cannot be read", () => {
    expect(readLogo(new Image(), painted([0, 0, 0, 0]))).toBeNull();
    expect(readLogo(new Image())).toBeNull();
    expect(
      readLogo(new Image(), () => ({
        drawImage: () => {
          throw new Error("tainted");
        },
        getImageData: () => ({
          data: new Uint8ClampedArray(4),
          width: 1,
          height: 1,
          colorSpace: "srgb" as const,
        }),
      })),
    ).toBeNull();
  });
});
