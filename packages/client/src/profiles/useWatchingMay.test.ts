import { waitFor } from "@testing-library/react";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";

const fetchProfileList =
  vi.fn<() => Promise<{ profiles: ViewerProfile[]; chosenProfileId: string | null }>>();

vi.mock("@ValenceClient/profiles/fetchProfileList", () => ({
  fetchProfileList: () => fetchProfileList(),
}));

beforeEach(() => {
  fetchProfileList.mockReset().mockResolvedValue({ profiles: [], chosenProfileId: null });
});

describe("useWatchingMay", () => {
  it("says what the owner keeps from the profile watching", async () => {
    fetchProfileList.mockResolvedValue({
      profiles: [aViewerProfile({ id: "kid", mayJoinParties: false })],
      chosenProfileId: "kid",
    });

    const { result } = renderHookInACache(() => useWatchingMay("mayJoinParties"));

    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });

  it("lets the profile until it is read", () => {
    fetchProfileList.mockReturnValue(new Promise(() => undefined));

    const { result } = renderHookInACache(() => useWatchingMay("mayJoinParties"));

    expect(result.current).toBe(true);
  });
});
