import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";
import { letTheCacheSettle } from "@ValenceTv/testing/letTheCacheSettle";
import { useMayRequest } from "@ValenceTv/requests/useMayRequest";
import type { ReactNode } from "react";

const mockAvailability = jest.fn(() =>
  Promise.resolve({ isEnabled: true, kinds: ["film", "series", "artist", "album", "book"] }),
);

const mockHeld = new Set<string>();

jest.mock("@ValenceClient/requests/fetchRequests", () => ({
  ...jest.requireActual<object>("@ValenceClient/requests/fetchRequests"),
  fetchRequestsAvailability: () => mockAvailability(),
}));

jest.mock("@ValenceClient/session/useWhatIMayDo", () => ({
  useWhatIMayDo: () => ({
    may: (permission: string) => mockHeld.has(permission),
    mayAdminister: false,
    isLoading: false,
  }),
}));

const aCache = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const WithTheCache = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  WithTheCache.displayName = "WithTheCache";

  return { client, wrapper: WithTheCache };
};

beforeEach(() => {
  mockHeld.clear();
  mockAvailability.mockClear();
});

describe("useMayRequest", () => {
  it("offers asking where requests are on and the viewer may ask", async () => {
    mockHeld.add("requests.ask");

    const { result } = await renderHook(() => useMayRequest(), { wrapper: aCache().wrapper });

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it("does not offer asking to a viewer who may not", async () => {
    const { client, wrapper } = aCache();
    const { result } = await renderHook(() => useMayRequest(), { wrapper });

    await waitFor(() => {
      expect(mockAvailability).toHaveBeenCalled();
    });
    await letTheCacheSettle(client);

    expect(result.current).toBe(false);
  });

  it("does not offer asking where requests are switched off", async () => {
    mockHeld.add("requests.ask");
    mockAvailability.mockResolvedValueOnce({
      isEnabled: false,
      kinds: ["film", "series", "artist", "album", "book"],
    });

    const { client, wrapper } = aCache();
    const { result } = await renderHook(() => useMayRequest(), { wrapper });

    await waitFor(() => {
      expect(mockAvailability).toHaveBeenCalled();
    });
    await letTheCacheSettle(client);

    expect(result.current).toBe(false);
  });
});
