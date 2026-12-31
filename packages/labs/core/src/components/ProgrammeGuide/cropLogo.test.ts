import { describe, expect, it, vi } from "vitest";
import { cropLogo } from "@ValenceLabs/core/components/ProgrammeGuide/cropLogo";

const sized = (width: number, height: number) => {
  const image = new Image();

  Object.defineProperty(image, "naturalWidth", { value: width });
  Object.defineProperty(image, "naturalHeight", { value: height });

  return image;
};

describe("cropLogo", () => {
  it("draws the part kept onto a picture of its own, no bigger than it needs", () => {
    const drawImage = vi.fn();
    const painterOf = vi.fn(() => ({ context: { drawImage }, toDataURL: () => "data:cropped" }));

    expect(
      cropLogo(sized(1000, 500), { x: 0.25, y: 0.2, width: 0.5, height: 0.6 }, painterOf),
    ).toBe("data:cropped");
    expect(painterOf).toHaveBeenCalledWith(320, 192);
    expect(drawImage).toHaveBeenCalledWith(expect.any(Image), 250, 100, 500, 300, 0, 0, 320, 192);
  });

  it("gives up on a logo with no size, no canvas, or one that cannot be drawn", () => {
    const crop = { x: 0, y: 0, width: 0.5, height: 0.5 };

    expect(cropLogo(sized(0, 0), crop)).toBeNull();
    expect(cropLogo(sized(100, 100), crop)).toBeNull();
    expect(
      cropLogo(sized(100, 100), crop, () => ({
        context: {
          drawImage: () => {
            throw new Error("tainted");
          },
        },
        toDataURL: () => "",
      })),
    ).toBeNull();
  });
});
