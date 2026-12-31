import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useRequestableBookFormats } from "@ValenceClient/requests/useRequestableBookFormats";
import type { RequestsAvailability } from "@ValenceContracts/schemas/Requests";

const fetchRequestsAvailability = vi.fn<() => Promise<RequestsAvailability>>();

vi.mock("@ValenceClient/requests/fetchRequests", () => ({
  fetchRequestsAvailability: () => fetchRequestsAvailability(),
  fetchRequestsOverview: vi.fn(),
}));

beforeEach(() => {
  fetchRequestsAvailability
    .mockReset()
    .mockResolvedValue({ isEnabled: true, kinds: ["book"], bookFormats: ["audiobook"] });
});

describe("useRequestableBookFormats", () => {
  it("names the formats a library holding them takes requests for", async () => {
    const { result } = renderHookInACache(() => useRequestableBookFormats());

    await waitFor(() => {
      expect(result.current).toEqual(["audiobook"]);
    });
  });

  it("names both formats where the server is too old to say", async () => {
    fetchRequestsAvailability.mockResolvedValue({ isEnabled: true, kinds: ["book"] });

    const { result } = renderHookInACache(() => useRequestableBookFormats());

    await waitFor(() => {
      expect(result.current).toEqual(["ebook", "audiobook"]);
    });
  });

  it("names none where requesting is off", async () => {
    fetchRequestsAvailability.mockResolvedValue({
      isEnabled: false,
      kinds: ["book"],
      bookFormats: ["ebook"],
    });

    const { result } = renderHookInACache(() => useRequestableBookFormats());

    await waitFor(() => {
      expect(fetchRequestsAvailability).toHaveBeenCalled();
    });
    expect(result.current).toEqual([]);
  });
});
