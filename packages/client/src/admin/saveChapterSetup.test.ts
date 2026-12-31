import { afterEach, describe, expect, it, vi } from "vitest";
import { saveChapterSetup } from "@ValenceClient/admin/saveChapterSetup";

const CHANGE = { prefersFound: true, looksOnline: true, listens: false, splitsAtScenes: false };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveChapterSetup", () => {
  it("sends the settings whole and reads back what was saved", async () => {
    const fetching = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(Response.json({ ...CHANGE, canListen: true })),
    );

    vi.stubGlobal("fetch", fetching);

    await expect(saveChapterSetup(CHANGE)).resolves.toEqual({ ...CHANGE, canListen: true });
    expect(fetching.mock.calls[0]?.[1]).toMatchObject({
      method: "PUT",
      body: JSON.stringify(CHANGE),
    });
  });

  it("answers with nothing where it was refused or not reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 403 }))),
    );
    await expect(saveChapterSetup(CHANGE)).resolves.toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    await expect(saveChapterSetup(CHANGE)).resolves.toBeNull();
  });
});
