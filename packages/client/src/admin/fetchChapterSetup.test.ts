import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchChapterSetup } from "@ValenceClient/admin/fetchChapterSetup";

const SETUP = {
  prefersFound: false,
  looksOnline: true,
  listens: false,
  splitsAtScenes: false,
  canListen: true,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchChapterSetup", () => {
  it("reads how chapter titles are found", async () => {
    const fetching = vi.fn((_url: string) => Promise.resolve(Response.json(SETUP)));

    vi.stubGlobal("fetch", fetching);

    await expect(fetchChapterSetup()).resolves.toEqual(SETUP);
    expect(fetching.mock.calls[0]?.[0]).toBe("/api/admin/chapters");
  });
});
