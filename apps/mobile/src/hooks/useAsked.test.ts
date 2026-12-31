import { renderHook, waitFor } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { fetchMediaRequests } from "@ValenceClient/requests/fetchMediaRequests";
import { fetchEveryone } from "@ValenceClient/profiles/fetchEveryone";
import { useAsked } from "@ValenceMobile/hooks/useAsked";

jest.mock("@ValenceClient/requests/fetchMediaRequests");

jest.mock("@ValenceClient/profiles/fetchEveryone", () => ({
  ...jest.requireActual<object>("@ValenceClient/profiles/fetchEveryone"),
  fetchEveryone: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchEveryone).mockResolvedValue([]);
});

describe("useAsked", () => {
  it("reads what was asked for, leaving out what nobody asked for", async () => {
    jest
      .mocked(fetchMediaRequests)
      .mockResolvedValue([
        aMediaRequest({ id: "asked", origin: "asked" }),
        aMediaRequest({ id: "followed", origin: "monitored" }),
      ]);

    const { result } = await renderHook(() => useAsked(), { wrapper: CacheScope });

    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });

    expect(result.current.mine.map((request) => request.id)).toEqual(["asked"]);
  });

  it("says so where the requests could not be read", async () => {
    jest.mocked(fetchMediaRequests).mockRejectedValue(new Error("No server"));

    const { result } = await renderHook(() => useAsked(), { wrapper: CacheScope });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});
