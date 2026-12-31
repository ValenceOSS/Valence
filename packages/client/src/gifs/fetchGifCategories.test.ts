import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { fetchGifCategories } from "@ValenceClient/gifs/fetchGifCategories";

const fetchMock = vi.fn((_url: string, _init?: RequestInit) =>
  Promise.resolve(
    Response.json({
      isOn: true,
      categories: [{ name: "hello", query: "hello", preview: "https://static.klipy.com/h.gif" }],
    }),
  ),
);

beforeEach(() => {
  installPlatform(aFakePlatform());
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  forgetPlatform();
  vi.unstubAllGlobals();
});

describe("fetchGifCategories", () => {
  it("reads whether GIFs are on, with the categories to start from", async () => {
    const read = await fetchGifCategories();

    expect(read.isOn).toBe(true);
    expect(read.categories[0]?.name).toBe("hello");
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/api/gifs/categories");
  });
});
