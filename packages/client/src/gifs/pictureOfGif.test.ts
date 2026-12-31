import { afterEach, describe, expect, it, vi } from "vitest";
import { pictureOfGif } from "@ValenceClient/gifs/pictureOfGif";

const GIF = {
  id: "wave",
  title: "Waving",
  still: "https://static.klipy.com/a.jpg",
  moving: "https://static.klipy.com/a.webp",
  picture: "https://static.klipy.com/a.gif",
  width: 640,
  height: 640,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pictureOfGif", () => {
  it("fetches the full GIF as a file to use like an upload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(new Blob(["GIF89a"], { type: "image/gif" })))),
    );

    const file = await pictureOfGif(GIF);

    expect(file?.name).toBe("wave.gif");
    expect(file?.type).toBe("image/gif");
  });

  it("answers nothing when the GIF could not be fetched", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 404 }))),
    );

    await expect(pictureOfGif(GIF)).resolves.toBeNull();
  });
});
