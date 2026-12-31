import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { createFlagCovers } from "@ValenceServer/music/editors/createFlagCovers";

const aFlag = async () =>
  new Uint8Array(
    await sharp({ create: { width: 64, height: 40, channels: 3, background: "#008751" } })
      .png()
      .toBuffer(),
  );

describe("createFlagCovers", () => {
  it("lights a country’s flag once and keeps it", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-flags-"));
    const flag = await aFlag();
    const bytes = vi.fn(() => Promise.resolve<Uint8Array | null>(flag));
    const covers = createFlagCovers({ directory, web: { bytes } });

    const cover = await covers.read("ng");

    expect(cover).not.toBeNull();
    expect(bytes).toHaveBeenCalledWith("https://flagcdn.com/w640/ng.png");
    expect((await sharp(cover ?? new Uint8Array()).metadata()).width).toBe(600);

    await covers.read("NG");

    expect(bytes).toHaveBeenCalledTimes(1);
    expect(await readdir(directory)).toEqual(["NG-tiles-10.jpg"]);
  });

  it("draws the world’s chart without asking for a flag", async () => {
    const bytes = vi.fn(() => Promise.resolve<Uint8Array | null>(null));
    const covers = createFlagCovers({
      directory: await mkdtemp(join(tmpdir(), "valence-flags-")),
      web: { bytes },
    });

    expect(await covers.read("GL")).not.toBeNull();
    expect(bytes).not.toHaveBeenCalled();
  });

  it("makes nothing of a code that is not a country’s, or a flag that could not be read", async () => {
    const covers = createFlagCovers({
      directory: await mkdtemp(join(tmpdir(), "valence-flags-")),
      web: { bytes: () => Promise.resolve(null) },
    });

    expect(await covers.read("../x")).toBeNull();
    expect(await covers.read("FR")).toBeNull();
  });

  it("tells of each cover it makes, and throws them all away to be drawn again", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-flags-"));
    const onMade = vi.fn();
    const covers = createFlagCovers({
      directory,
      web: { bytes: () => Promise.resolve(null) },
      onMade,
    });

    await covers.read("GL");

    expect(onMade).toHaveBeenCalledWith("GL");

    await covers.forget();

    expect(await readdir(directory).catch(() => [])).toEqual([]);
  });
});
