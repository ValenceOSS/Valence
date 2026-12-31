import { afterEach, describe, expect, it, vi } from "vitest";
import { saveHomePreferences } from "@ValenceClient/home/saveHomePreferences";

const CHOSEN = { leftOutLibraryIds: [], leftOutGenres: ["Animation"], leftOutSections: [] };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveHomePreferences", () => {
  it("sends only what changed, and answers with everything kept off now", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(CHOSEN)));

    vi.stubGlobal("fetch", fetchMock);

    await expect(saveHomePreferences({ leftOutGenres: ["Animation"] })).resolves.toEqual(CHOSEN);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/home-preferences",
      expect.objectContaining({ method: "PATCH", body: '{"leftOutGenres":["Animation"]}' }),
    );
  });

  it("answers nothing where the server turned the change down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 400 }))),
    );

    await expect(saveHomePreferences({ leftOutGenres: [] })).resolves.toBeNull();
  });

  it("answers nothing where the server could not be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(saveHomePreferences({ leftOutGenres: [] })).resolves.toBeNull();
  });
});
