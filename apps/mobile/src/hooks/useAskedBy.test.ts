import { act, renderHook, waitFor } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { fetchMediaRequests } from "@ValenceClient/requests/fetchMediaRequests";
import { fetchEveryone } from "@ValenceClient/profiles/fetchEveryone";
import { useAskedBy } from "@ValenceMobile/hooks/useAskedBy";

jest.mock("@ValenceClient/requests/fetchMediaRequests");

jest.mock("@ValenceClient/profiles/fetchEveryone", () => ({
  ...jest.requireActual<object>("@ValenceClient/profiles/fetchEveryone"),
  fetchEveryone: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchEveryone).mockResolvedValue([]);
  jest
    .mocked(fetchMediaRequests)
    .mockResolvedValue([
      aMediaRequest({ id: "dune", requestedBy: { id: "sam", name: "Sam" } }),
      aMediaRequest({ id: "arrival", requestedBy: { id: "ash", name: "Ash" } }),
    ]);
});

describe("useAskedBy", () => {
  it("names everybody who asked for anything, in order of name", async () => {
    const { result } = await renderHook(() => useAskedBy(), { wrapper: CacheScope });

    await waitFor(() => {
      expect(result.current.people.map(([, { name }]) => name)).toEqual(["Ash", "Sam"]);
    });
    expect(result.current.chosen).toBeNull();
    expect(result.current.shown).toHaveLength(2);
  });

  it("narrows the requests to what one of them asked for", async () => {
    const { result } = await renderHook(() => useAskedBy(), { wrapper: CacheScope });

    await waitFor(() => {
      expect(result.current.people).toHaveLength(2);
    });

    await act(() => {
      result.current.choose("sam");
    });

    expect(result.current.shown.map((request) => request.id)).toEqual(["dune"]);
  });
});
