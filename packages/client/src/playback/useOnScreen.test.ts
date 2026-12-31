import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aPersonOnScreen } from "@ValenceClient/testing/aPersonOnScreen";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useOnScreen } from "@ValenceClient/playback/useOnScreen";
import type { OnScreen } from "@ValenceContracts/schemas/OnScreen";

const fetchOnScreen = vi.hoisted(() => vi.fn<() => Promise<OnScreen>>());

const server = vi.hoisted(() => ({ has: true, isWanted: true }));

vi.mock("@ValenceClient/playback/fetchOnScreen", () => ({ fetchOnScreen }));
vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: () => server.has }));
vi.mock("@ValenceClient/profiles/fetchProfileList", () => ({
  fetchProfileList: () =>
    Promise.resolve({
      profiles: [aViewerProfile({ id: "pat", showsOnScreen: server.isWanted })],
      chosenProfileId: "pat",
    }),
}));

const FOUND = { people: [aPersonOnScreen(1)], songs: [] };

beforeEach(() => {
  server.has = true;
  server.isWanted = true;
  fetchOnScreen.mockReset().mockResolvedValue(FOUND);
});

describe("useOnScreen", () => {
  it("says what was found", async () => {
    const { result } = renderHookInACache(() => useOnScreen("film"));

    await waitFor(() => {
      expect(result.current).toEqual(FOUND);
    });
  });

  it("says nothing where nothing was found", async () => {
    fetchOnScreen.mockResolvedValue({ people: [], songs: [] });

    const { result } = renderHookInACache(() => useOnScreen("film"));

    await waitFor(() => {
      expect(fetchOnScreen).toHaveBeenCalled();
    });
    expect(result.current).toBeNull();
  });

  it.each([
    ["the server is too old", () => (server.has = false), true],
    ["the profile turned it off", () => (server.isWanted = false), true],
    ["the player cannot offer it", () => undefined, false],
  ])("does not ask where %s", async (_why, arrange, isOffered) => {
    arrange();

    const { result } = renderHookInACache(() => useOnScreen("film", isOffered));

    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    expect(fetchOnScreen).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });
});
