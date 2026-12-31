import type { Message } from "@ValenceI18n/MessageSchema";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { createImageCache } from "@ValenceServer/images/createImageCache";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import type { ImageFetcher } from "@ValenceServer/images/createImageCache";

const POSTER = "https://images.test/w500/poster.jpg";

const respondWith = (options: {
  ok?: boolean;
  status?: number;
  contentType?: string;
  bytes?: number;
}) => {
  const fetchImpl = vi.fn<ImageFetcher>(() =>
    Promise.resolve({
      ok: options.ok ?? true,
      status: options.status ?? 200,
      headers: { get: () => options.contentType ?? "image/jpeg" },
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(options.bytes ?? 1024)),
    }),
  );

  return fetchImpl;
};

const cache = async (fetchImpl: ImageFetcher, onProblem?: (url: string, why: Message) => void) => {
  const directory = await mkdtemp(join(tmpdir(), "valence-images-"));

  return {
    directory,
    instance: createImageCache({
      directory,
      fetchImpl,
      ...(onProblem === undefined ? {} : { onProblem }),
    }),
  };
};

describe("createImageCache", () => {
  it("fetches artwork the first time it is asked for", async () => {
    const fetchImpl = respondWith({});
    const { instance } = await cache(fetchImpl);

    const image = await instance.read(POSTER);

    expect(image?.contentType).toBe("image/jpeg");
    expect(image?.body.byteLength).toBe(1024);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("keeps it, so the catalogue is asked once and never again", async () => {
    const fetchImpl = respondWith({});
    const { instance } = await cache(fetchImpl);

    await instance.read(POSTER);
    const second = await instance.read(POSTER);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(second?.body.byteLength).toBe(1024);
  });

  it("remembers what type an image was", async () => {
    const { instance } = await cache(respondWith({ contentType: "image/webp" }));

    await instance.read(POSTER);

    expect((await instance.read(POSTER))?.contentType).toBe("image/webp");
  });

  it("writes one file per address", async () => {
    const { instance, directory } = await cache(respondWith({}));

    await instance.read(POSTER);
    await instance.read("https://images.test/w500/other.jpg");

    const written = await readdir(directory);

    expect(written.filter((name) => !name.endsWith(".type"))).toHaveLength(2);
  });

  it("leaves a gap rather than failing when the catalogue has no such image", async () => {
    const onProblem = vi.fn<(path: string, reason: Message) => void>();
    const { instance } = await cache(respondWith({ ok: false, status: 404 }), onProblem);

    await expect(instance.read(POSTER)).resolves.toBeNull();
    expect(onProblem).toHaveBeenCalledWith(POSTER, expect.anything());
    expect(onProblem.mock.calls[0]?.[1].message).toContain("404");
  });

  it("refuses something that is not an image", async () => {
    const onProblem = vi.fn<(path: string, reason: Message) => void>();
    const { instance } = await cache(respondWith({ contentType: "text/html" }), onProblem);

    await expect(instance.read(POSTER)).resolves.toBeNull();
    expect(onProblem).toHaveBeenCalledWith(POSTER, expect.anything());
    expect(onProblem.mock.calls[0]?.[1].message).toContain("isn’t an image");
  });

  it("refuses something that is a film rather than a poster, and says how big", async () => {
    const onProblem = vi.fn<(path: string, reason: Message) => void>();
    const { instance } = await cache(respondWith({ bytes: 40 * 1024 * 1024 }), onProblem);

    await expect(instance.read(POSTER)).resolves.toBeNull();
    expect(onProblem).toHaveBeenCalledWith(
      POSTER,
      "That image is 40MB, which is too large for artwork.",
    );
  });

  it("keeps the full-size lettering the catalogue actually serves", async () => {
    const onProblem = vi.fn<(path: string, reason: Message) => void>();
    const { instance } = await cache(respondWith({ bytes: 10 * 1024 * 1024 }), onProblem);

    await expect(instance.read(POSTER)).resolves.not.toBeNull();
    expect(onProblem).not.toHaveBeenCalled();
  });

  it("fetches a catalogue logo drawn as an SVG as its PNG, and keeps it under the drawing", async () => {
    const drawing = "https://image.tmdb.org/t/p/original/logo.svg";
    const fetchImpl = respondWith({ contentType: "image/png" });
    const { directory, instance } = await cache(fetchImpl);

    const image = await instance.read(drawing);

    expect(image?.contentType).toBe("image/png");
    expect(fetchImpl).toHaveBeenCalledWith("https://image.tmdb.org/t/p/original/logo.png");
    expect(await readdir(directory)).toContain(instance.nameFor(drawing));
    expect(await readdir(directory)).not.toContain(
      instance.nameFor("https://image.tmdb.org/t/p/original/logo.png"),
    );

    await instance.read(drawing);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("reports an unreachable catalogue rather than throwing", async () => {
    const onProblem = vi.fn<(path: string, reason: Message) => void>();
    const { instance } = await cache(
      () => Promise.reject(new Error("getaddrinfo failed")),
      onProblem,
    );

    await expect(instance.read(POSTER)).resolves.toBeNull();
    expect(onProblem).toHaveBeenCalledWith(POSTER, "getaddrinfo failed");
  });

  it("tells whoever is listening that the site was rate limiting, naming it", async () => {
    const { instance } = await cache(respondWith({ ok: false, status: 429 }));

    await expect(
      troubleWatch.during(() => instance.read("https://coverartarchive.org/release/1/front")),
    ).resolves.toEqual({
      value: null,
      trouble: { source: "Cover Art Archive", reason: "rateLimited" },
    });
  });

  it("tells whoever is listening that the site could not be reached", async () => {
    const { instance } = await cache(() => Promise.reject(new Error("getaddrinfo failed")));

    const { trouble } = await troubleWatch.during(() => instance.read(POSTER));

    expect(trouble).toEqual({ source: "images.test", reason: "unreachable" });
  });

  it("tells nobody anything where the site only has no such image", async () => {
    const { instance } = await cache(respondWith({ ok: false, status: 404 }));

    const { trouble } = await troubleWatch.during(() => instance.read(POSTER));

    expect(trouble).toBeNull();
  });

  it("names an address the same way every time", async () => {
    const { instance } = await cache(respondWith({}));

    expect(instance.nameFor(POSTER)).toBe(instance.nameFor(POSTER));
    expect(instance.nameFor(POSTER)).not.toBe(instance.nameFor("https://images.test/x.jpg"));
  });
});

describe("what the cache does with an answer it cannot use", () => {
  it("assumes a photograph where the catalogue names no type at all", async () => {
    const fetchImpl = vi.fn<ImageFetcher>(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        headers: { get: () => null },
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(64)),
      }),
    );

    const { instance } = await cache(fetchImpl);

    await expect(instance.read(POSTER)).resolves.toMatchObject({ contentType: "image/jpeg" });
  });

  it("reads the type without the charset the catalogue tacked on", async () => {
    const fetchImpl = vi.fn<ImageFetcher>(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        headers: { get: () => "image/png; charset=binary" },
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(64)),
      }),
    );

    const { instance } = await cache(fetchImpl);

    await expect(instance.read(POSTER)).resolves.not.toBeNull();
  });

  it("says so, and keeps nothing, when the catalogue cannot be reached", async () => {
    const onProblem = vi.fn<(path: string, reason: Message) => void>();
    const fetchImpl = vi.fn<ImageFetcher>(() => Promise.reject(new Error("the network went away")));

    const { instance } = await cache(fetchImpl, onProblem);

    await expect(instance.read(POSTER)).resolves.toBeNull();
    expect(onProblem).toHaveBeenCalledWith(POSTER, "the network went away");
  });

  it("forgets one image, so the next read fetches it afresh", async () => {
    const fetchImpl = respondWith({});
    const { directory, instance } = await cache(fetchImpl);

    await instance.read(POSTER);
    await instance.read("https://images.test/w500/other.jpg");
    await instance.forget(POSTER);

    expect(await readdir(directory)).toHaveLength(2);

    await instance.read(POSTER);

    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("forgets an image it never held without complaint", async () => {
    const { instance } = await cache(respondWith({}));

    await expect(instance.forget(POSTER)).resolves.toBeUndefined();
  });

  it("narrows a picture once for a grid, and keeps the narrow copy", async () => {
    const wide = await sharp({
      create: { width: 1000, height: 1500, channels: 3, background: "#336699" },
    })
      .jpeg()
      .toBuffer();
    const fetchImpl = vi.fn<ImageFetcher>(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        headers: { get: () => "image/jpeg" },
        arrayBuffer: () =>
          Promise.resolve(wide.buffer.slice(wide.byteOffset, wide.byteOffset + wide.byteLength)),
      }),
    );
    const { directory, instance } = await cache(fetchImpl);

    const narrow = await instance.read(POSTER, 342);
    const again = await instance.read(POSTER, 342);

    expect(narrow?.contentType).toBe("image/webp");
    expect((await sharp(Buffer.from(narrow?.body ?? new ArrayBuffer(0))).metadata()).width).toBe(
      342,
    );
    expect(again?.body.byteLength).toBe(narrow?.body.byteLength);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect((await readdir(directory)).some((name) => name.endsWith("-w342"))).toBe(true);
  });

  it("serves the whole picture where it cannot be narrowed", async () => {
    const { instance } = await cache(respondWith({}));

    const image = await instance.read(POSTER, 342);

    expect(image?.contentType).toBe("image/jpeg");
    expect(image?.body.byteLength).toBe(1024);
  });

  it("forgets the narrow copy with the whole picture", async () => {
    const wide = await sharp({
      create: { width: 600, height: 900, channels: 3, background: "#993366" },
    })
      .jpeg()
      .toBuffer();
    const { directory, instance } = await cache(
      vi.fn<ImageFetcher>(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => "image/jpeg" },
          arrayBuffer: () =>
            Promise.resolve(wide.buffer.slice(wide.byteOffset, wide.byteOffset + wide.byteLength)),
        }),
      ),
    );

    await instance.read(POSTER, 342);
    await instance.forget(POSTER);

    expect(await readdir(directory)).toEqual([]);
  });
});

describe("pictures kept where anybody may fetch them", () => {
  /**
   * A cache that keeps public copies, over a catalogue answering with a real picture.
   *
   * @returns The cache and the folder its public copies go in.
   */
  const publishing = async () => {
    const wide = await sharp({
      create: { width: 800, height: 1200, channels: 3, background: "#669933" },
    })
      .jpeg()
      .toBuffer();
    const directory = await mkdtemp(join(tmpdir(), "valence-images-"));
    const shown = join(directory, "public");

    return {
      shown,
      instance: createImageCache({
        directory,
        fetchImpl: vi.fn<ImageFetcher>(() =>
          Promise.resolve({
            ok: true,
            status: 200,
            headers: { get: () => "image/jpeg" },
            arrayBuffer: () =>
              Promise.resolve(
                wide.buffer.slice(wide.byteOffset, wide.byteOffset + wide.byteLength),
              ),
          }),
        ),
        publish: { directory: shown, nameOf: () => "a".repeat(32) },
      }),
    };
  };

  it("keeps a narrow copy under the name it is served by", async () => {
    const { shown, instance } = await publishing();

    await instance.read(POSTER, 342);

    expect(await readdir(shown)).toEqual([`${"a".repeat(32)}-w342.webp`]);
  });

  it("forgets the copy it kept with the picture", async () => {
    const { shown, instance } = await publishing();

    await instance.read(POSTER, 342);
    await instance.forget(POSTER);

    expect(await readdir(shown)).toEqual([]);
  });
});
