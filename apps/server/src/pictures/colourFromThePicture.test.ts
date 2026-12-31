import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { profileColourOf } from "@ValenceCore/functions/profileColourOf";
import {
  FACES_COLOURED_AT_ONCE,
  colourFromThePicture,
} from "@ValenceServer/pictures/colourFromThePicture";

const PHOTO = { kind: "photo", isVideo: false, frame: null, hasFramedPicture: true } as const;

const RED = profileColourOf([255, 0, 0]);

const A_PHOTO = { photoPath: "p1.png", colour: "#3a8ee8", avatar: PHOTO };

const aFolderWithARedFace = async () => {
  const directory = await mkdtemp(join(tmpdir(), "valence-faces-"));

  await mkdir(join(directory, "processed"), { recursive: true });
  await writeFile(
    join(directory, "processed", "p1.framed.webp"),
    await sharp({ create: { width: 40, height: 40, channels: 3, background: "#ff0000" } })
      .webp({ lossless: true })
      .toBuffer(),
  );

  return directory;
};

describe("colourFromThePicture", () => {
  it("sets a photo’s colour from its picture", async () => {
    const directory = await aFolderWithARedFace();
    const write = vi.fn(() => Promise.resolve(true));

    await expect(colourFromThePicture(directory, A_PHOTO, write)).resolves.toBe(true);
    expect(write).toHaveBeenCalledWith(RED, "p1.png");
  });

  it("says the colour was not set where the picture changed since it was read", async () => {
    const directory = await aFolderWithARedFace();
    const write = vi.fn(() => Promise.resolve(false));

    await expect(colourFromThePicture(directory, A_PHOTO, write)).resolves.toBe(false);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it("leaves a face that already has its picture’s colour alone", async () => {
    const directory = await aFolderWithARedFace();
    const write = vi.fn(() => Promise.resolve(true));

    await expect(colourFromThePicture(directory, { ...A_PHOTO, colour: RED }, write)).resolves.toBe(
      false,
    );
    expect(write).not.toHaveBeenCalled();
  });

  it("leaves a face whose picture cannot be read alone", async () => {
    const directory = await aFolderWithARedFace();
    const write = vi.fn(() => Promise.resolve(true));

    await expect(
      colourFromThePicture(directory, { ...A_PHOTO, photoPath: "p2.png" }, write),
    ).resolves.toBe(false);
    expect(write).not.toHaveBeenCalled();
  });

  it("leaves a face whose colour does not come from its picture alone", async () => {
    const directory = await aFolderWithARedFace();
    const write = vi.fn(() => Promise.resolve(true));

    for (const face of [
      { photoPath: null, colour: null, avatar: PHOTO },
      { photoPath: "p1.png", colour: null, avatar: null },
      { photoPath: "p1.png", colour: null, avatar: { ...PHOTO, isVideo: true } },
      {
        photoPath: "p1.png",
        colour: null,
        avatar: { kind: "drawn", style: "adventurer", seed: "Sam" } as const,
      },
    ]) {
      await expect(colourFromThePicture(directory, face, write)).resolves.toBe(false);
    }

    expect(write).not.toHaveBeenCalled();
  });

  it("colours a few faces at once", () => {
    expect(FACES_COLOURED_AT_ONCE).toBe(4);
  });
});
