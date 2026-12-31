import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { aLibrary } from "@ValenceClient/testing/aLibrary";
import { useHomePageChoices } from "@ValenceClient/home/useHomePageChoices";

const serverHas = vi.hoisted(() => vi.fn<() => boolean | null>());

vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: serverHas }));

const fetchMock = vi.fn((path: string) =>
  Promise.resolve(
    Response.json(
      path.startsWith("/api/home-preferences")
        ? { leftOutLibraryIds: [], leftOutGenres: ["Anime"], leftOutSections: [] }
        : path.startsWith("/api/library-facets")
          ? {
              genres: ["Drama", "Comedy"],
              decades: [],
              maxRating: 0,
              audioLanguages: [],
              audioCodecs: [],
              audioChannels: [],
              occasions: [],
            }
          : [
              aLibrary({
                id: "00000000-0000-4000-8000-0000000000a2",
                name: "Shows",
                kind: "shows",
              }),
              aLibrary({
                id: "00000000-0000-4000-8000-0000000000a3",
                name: "Albums",
                kind: "music",
              }),
              aLibrary({ id: "00000000-0000-4000-8000-0000000000a1", name: "Films" }),
            ],
    ),
  ),
);

beforeEach(() => {
  serverHas.mockReset().mockReturnValue(true);
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

describe("useHomePageChoices", () => {
  it("offers the films and programmes libraries and every genre, by name", async () => {
    const { result } = renderHookInACache(() => useHomePageChoices());

    await waitFor(() => {
      expect(result.current.genres).toEqual(["Anime", "Comedy", "Drama"]);
    });
    await waitFor(() => {
      expect(result.current.libraries.map((library) => library.name)).toEqual(["Films", "Shows"]);
    });
    expect(result.current.preferences).toEqual({
      leftOutLibraryIds: [],
      leftOutGenres: ["Anime"],
      leftOutSections: [],
    });
    expect(result.current.isOffered).toBe(true);
  });

  it("offers nothing and asks nothing of a server that does not keep it", () => {
    serverHas.mockReturnValue(false);

    const { result } = renderHookInACache(() => useHomePageChoices());

    expect(result.current.preferences).toBeNull();
    expect(result.current.isOffered).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
