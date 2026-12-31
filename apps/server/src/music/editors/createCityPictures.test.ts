import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { createCityPictures } from "@ValenceServer/music/editors/createCityPictures";

const aPhoto = async () =>
  new Uint8Array(
    await sharp({ create: { width: 160, height: 90, channels: 3, background: "#336699" } })
      .jpeg()
      .toBuffer(),
  );

describe("createCityPictures", () => {
  it("squares the photograph heading a city’s Wikipedia article, once, and keeps it", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-cities-"));
    const photo = await aPhoto();
    const json = vi.fn((): Promise<JsonValue | null> =>
      Promise.resolve({ originalimage: { source: "https://upload.wikimedia.org/a.jpg" } }),
    );
    const bytes = vi.fn(() => Promise.resolve<Uint8Array | null>(photo));
    const pictures = createCityPictures({ directory, web: { json, bytes } });

    const picture = await pictures.read("New York City");

    expect(json).toHaveBeenCalledWith(
      "https://en.wikipedia.org/api/rest_v1/page/summary/New_York_City",
    );
    expect(bytes).toHaveBeenCalledWith("https://upload.wikimedia.org/a.jpg");
    expect((await sharp(picture ?? new Uint8Array()).metadata()).width).toBe(600);

    await pictures.read("New York City");

    expect(json).toHaveBeenCalledTimes(1);
    expect(await readdir(directory)).toEqual(["new-york-city.jpg"]);
  });

  it("makes nothing where the article has no photograph, or there is no name", async () => {
    const pictures = createCityPictures({
      directory: await mkdtemp(join(tmpdir(), "valence-cities-")),
      web: { json: () => Promise.resolve({}), bytes: () => Promise.resolve(null) },
    });

    expect(await pictures.read("Nowhere")).toBeNull();
    expect(await pictures.read(" ! ")).toBeNull();
  });

  it("tells of each photograph it keeps and each city it finds none for, and forgets them all", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-cities-"));
    const photo = await aPhoto();
    const onMade = vi.fn();
    const onMissing = vi.fn();
    const pictures = createCityPictures({
      directory,
      web: {
        json: (url) =>
          Promise.resolve(
            url.endsWith("/Leeds")
              ? { originalimage: { source: "https://upload.wikimedia.org/l.jpg" } }
              : {},
          ),
        bytes: () => Promise.resolve(photo),
      },
      onMade,
      onMissing,
    });

    await pictures.read("Leeds");
    await pictures.read("Nowhere");

    expect(onMade).toHaveBeenCalledWith("Leeds", "https://upload.wikimedia.org/l.jpg");
    expect(onMissing).toHaveBeenCalledWith("Nowhere");

    await pictures.forget();

    expect(await readdir(directory).catch(() => [])).toEqual([]);
  });
});
