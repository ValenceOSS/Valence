import { describe, expect, it, vi } from "vitest";
import { readKlipy } from "@ValenceServer/gifs/readKlipy";

const SIZE = {
  gif: { url: "https://static.klipy.com/a.gif", width: 640, height: 480 },
  webp: { url: "https://static.klipy.com/a.webp" },
  jpg: { url: "https://static.klipy.com/a.jpg" },
};

/**
 * A fetch that answers every address with the same body.
 *
 * @param body - What KLIPY says.
 * @param ok - Whether it answered well.
 * @returns The fetch, to see what was asked.
 */
const answering = (body: object, ok = true) =>
  vi.fn((url: string) =>
    Promise.resolve(
      new Response(JSON.stringify(body), { status: ok ? 200 : 403, headers: { "x-url": url } }),
    ),
  );

describe("readKlipy", () => {
  it("searches for what was typed, as this profile, leaving out anything that is not a GIF", async () => {
    const fetchImpl = answering({
      result: true,
      data: {
        data: [{ slug: "wave", title: "Waving", file: { sm: SIZE, md: SIZE } }, { type: "ad" }],
        has_next: true,
      },
    });

    const page = await readKlipy("key", "p1", fetchImpl).search("hello", 2);

    expect(page).toEqual({
      gifs: [
        {
          id: "wave",
          title: "Waving",
          still: "https://static.klipy.com/a.jpg",
          moving: "https://static.klipy.com/a.webp",
          picture: "https://static.klipy.com/a.gif",
          width: 640,
          height: 480,
        },
      ],
      hasMore: true,
    });

    const asked = new URL(String(fetchImpl.mock.calls[0]?.[0]));

    expect(asked.pathname).toBe("/api/v1/key/gifs/search");
    expect(asked.searchParams.get("q")).toBe("hello");
    expect(asked.searchParams.get("page")).toBe("2");
    expect(asked.searchParams.get("customer_id")).toBe("p1");
  });

  it("shows what is trending when nothing was typed", async () => {
    const fetchImpl = answering({ data: { data: [], has_next: false } });

    await readKlipy("key", "p1", fetchImpl).search("", 1);

    const asked = new URL(String(fetchImpl.mock.calls[0]?.[0]));

    expect(asked.pathname).toBe("/api/v1/key/gifs/trending");
    expect(asked.searchParams.has("q")).toBe(false);
  });

  it("reads the categories to start from", async () => {
    const fetchImpl = answering({
      data: {
        categories: [
          { category: "hello", query: "hello", preview_url: "https://static.klipy.com/h.gif" },
        ],
      },
    });

    expect(await readKlipy("key", "p1", fetchImpl).categories()).toEqual([
      { name: "hello", query: "hello", preview: "https://static.klipy.com/h.gif" },
    ]);
  });

  it("answers nothing when KLIPY refuses the key or cannot be reached", async () => {
    expect(await readKlipy("bad", "p1", answering({}, false)).search("hi", 1)).toBeNull();
    expect(
      await readKlipy("key", "p1", () => Promise.reject(new Error("offline"))).categories(),
    ).toBeNull();
  });
});
