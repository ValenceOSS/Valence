import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { profileColourOf } from "@ValenceCore/functions/profileColourOf";
import { colourOfAFace } from "@ValenceServer/pictures/colourOfAFace";

const ACROSS = 32;

const aPicture = (background: string) =>
  sharp({ create: { width: 40, height: 40, channels: 3, background } })
    .png()
    .toBuffer();

const aPictureOfPixels = (pixelAt: (column: number) => readonly number[]) =>
  sharp(
    Buffer.from(Array.from({ length: ACROSS * ACROSS }, (_, at) => pixelAt(at % ACROSS)).flat()),
    { raw: { width: ACROSS, height: ACROSS, channels: 4 } },
  )
    .png()
    .toBuffer();

describe("colourOfAFace", () => {
  it("gives a picture of one colour that colour, made a profile’s", async () => {
    expect(await colourOfAFace(await aPicture("#ff0000"))).toBe(profileColourOf([255, 0, 0]));
  });

  it("gives a grey picture a grey", async () => {
    expect(await colourOfAFace(await aPicture("#808080"))).toBe(profileColourOf([128, 128, 128]));
  });

  it("lets the most colourful part of a picture count for the most", async () => {
    expect(
      await colourOfAFace(
        await aPictureOfPixels((column) => (column < 4 ? [255, 0, 0, 255] : [255, 255, 255, 255])),
      ),
    ).toBe(profileColourOf([255, 0, 0]));
  });

  it("pays no heed to what is see-through", async () => {
    expect(
      await colourOfAFace(
        await aPictureOfPixels((column) =>
          column < ACROSS / 2 ? [255, 0, 0, 255] : [0, 0, 255, 0],
        ),
      ),
    ).toBe(profileColourOf([255, 0, 0]));
  });

  it("gives nothing for a picture that shows nothing", async () => {
    await expect(colourOfAFace(await aPictureOfPixels(() => [0, 0, 255, 0]))).resolves.toBeNull();
  });

  it("gives nothing for what is not a picture", async () => {
    await expect(colourOfAFace(new TextEncoder().encode("not a picture"))).resolves.toBeNull();
  });
});
