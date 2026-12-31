import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { profileColourOf } from "@ValenceCore/functions/profileColourOf";
import { colourOfAKeptFace } from "@ValenceServer/pictures/colourOfAKeptFace";

const aPicture = (background: string) =>
  sharp({ create: { width: 40, height: 40, channels: 3, background } })
    .webp({ lossless: true })
    .toBuffer();

const aFolderWith = async (files: Record<string, Uint8Array>) => {
  const directory = await mkdtemp(join(tmpdir(), "valence-faces-"));

  for (const [path, body] of Object.entries(files)) {
    await mkdir(join(directory, path, ".."), { recursive: true });
    await writeFile(join(directory, path), body);
  }

  return directory;
};

describe("colourOfAKeptFace", () => {
  it("works the colour out from the face as it is shown framed", async () => {
    const directory = await aFolderWith({
      "processed/p1.webp": await aPicture("#0000ff"),
      "processed/p1.framed.webp": await aPicture("#ff0000"),
    });

    expect(await colourOfAKeptFace(directory, "p1.png")).toBe(profileColourOf([255, 0, 0]));
  });

  it("gives nothing for a face that is gone", async () => {
    const directory = await aFolderWith({});

    await expect(colourOfAKeptFace(directory, "p1.png")).resolves.toBeNull();
  });

  it("gives nothing for a face that cannot be read as a still", async () => {
    const directory = await aFolderWith({
      "originals/p1.mp4": new TextEncoder().encode("moving"),
    });

    await expect(colourOfAKeptFace(directory, "p1.mp4")).resolves.toBeNull();
  });
});
