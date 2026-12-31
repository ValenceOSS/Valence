import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useMayRequestSongs } from "@ValenceClient/requests/useMayRequestSongs";
import type { MyPermissions } from "@ValenceContracts/schemas/Permission";
import type { RequestsAvailability } from "@ValenceContracts/schemas/Requests";

const fetchMyPermissions = vi.fn<() => Promise<MyPermissions>>();
const fetchRequestsAvailability = vi.fn<() => Promise<RequestsAvailability>>();

vi.mock("@ValenceClient/session/fetchMyPermissions", () => ({
  fetchMyPermissions: () => fetchMyPermissions(),
}));

vi.mock("@ValenceClient/requests/fetchRequests", () => ({
  fetchRequestsAvailability: () => fetchRequestsAvailability(),
  fetchRequestsOverview: vi.fn(),
}));

beforeEach(() => {
  fetchMyPermissions
    .mockReset()
    .mockResolvedValue({ permissions: ["requests.askMusic"], isAdministrator: false });
  fetchRequestsAvailability
    .mockReset()
    .mockResolvedValue({ isEnabled: true, kinds: ["artist", "album"], songs: true });
});

describe("useMayRequestSongs", () => {
  it("lets somebody who may ask for music ask for a song where the server can fetch one", async () => {
    const { result } = renderHookInACache(() => useMayRequestSongs());

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it("does not where the server cannot fetch a song on its own, or is too old to say", async () => {
    fetchRequestsAvailability.mockResolvedValue({ isEnabled: true, kinds: ["artist", "album"] });

    const { result } = renderHookInACache(() => useMayRequestSongs());

    await waitFor(() => {
      expect(fetchRequestsAvailability).toHaveBeenCalled();
    });
    expect(result.current).toBe(false);
  });

  it("does not for somebody who may not ask for music", async () => {
    fetchMyPermissions.mockResolvedValue({ permissions: ["requests.ask"], isAdministrator: false });

    const { result } = renderHookInACache(() => useMayRequestSongs());

    await waitFor(() => {
      expect(fetchMyPermissions).toHaveBeenCalled();
    });
    expect(result.current).toBe(false);
  });
});
