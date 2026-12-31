import { waitFor } from "@testing-library/react";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";

const fetchProfileList =
  vi.fn<() => Promise<{ profiles: ViewerProfile[]; chosenProfileId: string | null }>>();

vi.mock("@ValenceClient/profiles/fetchProfileList", () => ({
  fetchProfileList: () => fetchProfileList(),
}));

beforeEach(() => {
  fetchProfileList.mockReset().mockResolvedValue({ profiles: [], chosenProfileId: null });
});

describe("useIsWatchingKids", () => {
  it("says so when a kids’ profile is watching", async () => {
    fetchProfileList.mockResolvedValue({
      profiles: [aViewerProfile({ id: "kid", isKids: true })],
      chosenProfileId: "kid",
    });

    const { result } = renderHookInACache(() => useIsWatchingKids());

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it("says not for a grown-up’s profile", async () => {
    fetchProfileList.mockResolvedValue({
      profiles: [aViewerProfile({ id: "adult", isKids: false })],
      chosenProfileId: "adult",
    });

    const { result } = renderHookInACache(() => useIsWatchingKids());

    await waitFor(() => {
      expect(fetchProfileList).toHaveBeenCalled();
    });
    expect(result.current).toBe(false);
  });

  it("says not until the profile is read", () => {
    fetchProfileList.mockReturnValue(new Promise(() => undefined));

    const { result } = renderHookInACache(() => useIsWatchingKids());

    expect(result.current).toBe(false);
  });
});
